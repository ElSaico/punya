import { setTimeout as sleep } from 'node:timers/promises';
import { inflateSync } from 'node:zlib';
import { Subscriber } from 'zeromq';

/** EDDN's public relay. */
export const EDDN_RELAY = 'tcp://eddn.edcd.io:9500';

/** The pause before subscribing again after the subscription failed. */
const RETRY_DELAY_MS = 5000;

export interface SubscribeOptions {
	url?: string;
	/**
	 * How long without a message before the subscription is opened afresh. ZeroMQ reconnects a
	 * dropped connection by itself, but not one that stays open after the relay has stopped
	 * sending to it.
	 */
	silenceTimeoutMs?: number;
	/** Ends the subscription. */
	signal?: AbortSignal;
}

/**
 * Subscribes to the EDDN relay and calls `onMessage` with each message as JSON text, one at a
 * time, until `signal` aborts. A message that fails to decompress or to be handled is logged and
 * skipped.
 */
export async function subscribeToEddn(
	onMessage: (json: string, receivedAt: Date) => Promise<void>,
	{ url = EDDN_RELAY, silenceTimeoutMs = 5 * 60 * 1000, signal }: SubscribeOptions = {}
): Promise<void> {
	const aborted = () => signal?.aborted === true;
	while (!aborted()) {
		const socket = new Subscriber({ receiveTimeout: silenceTimeoutMs });
		const closeOnAbort = () => socket.close();
		signal?.addEventListener('abort', closeOnAbort, { once: true });
		try {
			socket.connect(url);
			socket.subscribe();
			for (;;) {
				const [compressed] = await socket.receive();
				if (compressed === undefined) continue;
				const receivedAt = new Date();
				let json: string;
				try {
					json = inflateSync(compressed).toString('utf8');
				} catch (error) {
					console.warn('eddn: skipped a message that failed to decompress', error);
					continue;
				}
				try {
					await onMessage(json, receivedAt);
				} catch (error) {
					console.error('eddn: failed to ingest a message', error);
				}
			}
		} catch (error) {
			if (aborted()) break;
			if (isTimeout(error)) {
				console.warn(`eddn: no message for ${silenceTimeoutMs / 1000} s, resubscribing`);
			} else {
				console.error('eddn: subscription failed, resubscribing', error);
				await sleep(RETRY_DELAY_MS, undefined, { signal }).catch(() => {});
			}
		} finally {
			signal?.removeEventListener('abort', closeOnAbort);
			if (!socket.closed) socket.close();
		}
	}
}

function isTimeout(error: unknown): boolean {
	return error instanceof Error && 'code' in error && error.code === 'EAGAIN';
}
