# Opportunity endpoints for Route Activities

Status: ready-for-agent
Blocked by: 07, 02

`GET /activities/{power-commodities,trade,mining}/opportunities`. The pairing rules:
- both endpoints lie within `maxDistance` of the Reference System;
- for Acquisition, the origin is a Supporting System of the destination;
- for Reinforcement and Undermining Mining, origin and destination are the same system;
- Trade only qualifies at a profit of 40% or more;
- at most 3 origins per destination, the best by margin.

Return both distances and the `observedAt` of each input. Integration-test against PostGIS.
