"""Verify the frozen Punya migration inventory from the checkout root."""
from collections import Counter
from pathlib import Path
import re
import subprocess

PIN = "4c8aa68b6cfd575de34f15ec7fbd64186f24a85e"
ROOT = Path(__file__).resolve().parents[2]
V1 = ROOT / ".scratch/v1"
ADOPTION = ROOT / "openspec/adoption"
CHANGES = ROOT / "openspec/changes"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def frozen(path):
    name = path.relative_to(ROOT).as_posix()
    return subprocess.check_output(["git", "show", f"{PIN}:{name}"], cwd=ROOT)


def metadata(text, field):
    match = re.search(rf"^{field}: (.+)$", text, re.M)
    return match[1].strip() if match else ""


def verify():
    paths = subprocess.check_output(
        ["git", "ls-tree", "-r", "--name-only", PIN, ".scratch/v1", "docs/adr", "GLOSSARY.md"],
        cwd=ROOT, text=True,
    ).splitlines()
    for name in paths:
        path = ROOT / name
        require(path.read_bytes() == frozen(path), f"Historical source changed: {name}")
    originals = dict(re.findall(r"^(\d+)\. (As .+)$", (V1 / "spec.md").read_text(), re.M))
    rows = {}
    for line in (ADOPTION / "stories.md").read_text().splitlines():
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if cells[0].isdigit():
            require(len(cells) == 4 and cells[0] not in rows, "Malformed or duplicate story")
            key, wording, disposition, references = cells
            require(wording == originals.get(key), f"Story {key} wording differs")
            require(re.match(r"^(Partial|Pending) · \S", disposition), f"Missing disposition on story {key}")
            require("](" in references, f"Story {key} has no evidence or owner")
            rows[key] = references
    require(rows.keys() == originals.keys() == {str(n) for n in range(1, 63)}, "Story inventory differs")
    index = (ADOPTION / "tickets.md").read_text()
    sections = dict(re.findall(r"^## (\d\d) · [^\n]*\n(.*?)(?=^## \d\d · |\Z)", index, re.M | re.S))
    states = Counter()
    tickets = sorted((V1 / "issues").glob("*.md"))
    require(len(tickets) == len(sections) == 14, "Ticket inventory differs")
    taskfiles = sorted(CHANGES.glob("*/tasks.md"))
    require(len(taskfiles) == 6, "Pending changes differ")
    for path in tickets:
        key = path.name[:2]
        source = path.read_text()
        status = metadata(source, "Status")
        states[status] += 1
        deps = metadata(source, "Blocked by") or "none"
        marker = f"Original dependencies {deps}."
        section = sections[key]
        require(marker in section and status in section, f"Ticket {key} metadata differs")
        if "## Comments" in source:
            require(f"{path.name}#comments" in section, f"Ticket {key} lost its comments")
        if status == "resolved":
            continue
        owned = [p for p in taskfiles if path.name in p.read_text()]
        require(len(owned) == 1, f"Ticket {key} needs one task owner")
        tasks = owned[0].read_text()
        actor = "human" if status == "ready-for-human" else "agent"
        require(marker in tasks and f"Owner: {actor}." in tasks, f"Ticket {key} lost owner or dependencies")
        require("Claim: none." in tasks and "Project hold: active" in tasks, f"Ticket {key} lost claim or hold")
        task_ids = re.findall(r"^- \[ \] 1\.\d+ (T-\d+) Verify (V1-\d+-\d+)\.", tasks, re.M)
        require(task_ids and len(set(k for k, _ in task_ids)) == len(task_ids), f"Ticket {key} task IDs differ")
        delta = next((owned[0].parent / "specs").glob("*/spec.md")).read_text()
        requirements = re.findall(r"^### Requirement: (.+)$", delta, re.M)
        require(sorted(requirements) == sorted(r for _, r in task_ids), f"Ticket {key} changed task completion or criteria")
        story_ids = set(re.search(r"Original story IDs: ([\d, ]+)", tasks)[1].split(", "))
        mapped = {k for k, refs in rows.items() if f"changes/{owned[0].parent.name}/tasks.md" in refs}
        require(mapped == story_ids, f"Ticket {key} story links differ")
    require(states == {"resolved": 8, "ready-for-agent": 5, "ready-for-human": 1}, "Source counts differ")
    for doc in (ROOT / "openspec").rglob("*.md"):
        for url in re.findall(r"\[[^\]\n]+\]\(([^)\s]+)\)", doc.read_text()):
            if not url.startswith(("https://", "http://", "#")):
                require((doc.parent / url.partition("#")[0]).resolve().exists(), f"Broken link in {doc.name}: {url}")
    print("62 stories, 14 tickets, 6 task owners, dependencies, dispositions, comments, frozen sources and links verified.")


if __name__ == "__main__":
    verify()
