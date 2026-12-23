"""Refresh the English research figure from the independent finite-horizon check."""
import csv
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "apps/strategy-lab/public/research"
with (root / "roulette-check.csv").open() as f:
    series = [row for row in csv.DictReader(f) if row["system"] == "Martingale"]
assert [int(row["round_limit"]) for row in series] == list(range(1, 201))
cross = next(row for row in series if float(row["goal"]) > float(row["bust"]))
assert cross["round_limit"] == "102"
end = series[-1]
x = lambda n: 98 + 4.2 * n
y = lambda prob: 510 - 540 * prob
mint, coral, ink = "#63e3cf", "#ff9984", "#f6f8fc"
svg = ['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 790" width="1200" height="790" role="img" aria-labelledby="name desc">
<title id="name">A frequent win can still mean a loss on average</title>
<desc id="desc">European roulette with Martingale. By spin 200, 59.51 percent reach 150 dollars, 38.02 percent reach zero and 2.47 percent are still playing. Mean net result is minus 8.71 dollars.</desc>
<rect width="1200" height="790" rx="18" fill="#101d31"/>
<g font-family="Arial, Helvetica, sans-serif" fill="#c0cde0" font-size="20">''']


def label(a, b, text, size=20, colour="#c0cde0", weight=400, align="start"):
    svg.append(f'<text x="{a}" y="{b}" text-anchor="{align}" font-size="{size}" fill="{colour}" font-weight="{weight}">{text}</text>')


def rule(a, b, c, d):
    svg.append(f'<path d="M{a} {b}L{c} {d}" stroke="#40506a" stroke-width="1.5"/>')


label(54, 51, "PROBAFRAME    /    ROULETTE     •     EXACT MODEL", 18, mint, 700)
label(54, 106, "Most hit the goal. The average session loses $8.71.", 41, ink, 700)
label(54, 148, "Start at $100. Stop at $150, at zero or after 200 spins. Each line includes all earlier stops.", 23)
for pct in range(0, 61, 20):
    cy = y(pct / 100)
    rule(x(0), cy, x(200), cy)
    label(82, cy + 7, f"{pct}%", align="end")
for n in range(0, 201, 50):
    label(x(n), 542, str(n), align="middle")
label(980, 542, "Spin limit")
svg.append(f'<path d="M{x(102)} 247V510" stroke="#a3b6d5" stroke-dasharray="5 6" stroke-width="2"/>')
label(112, 229, "At 102 spins the goal first", 21, ink, 700)
label(112, 257, "becomes more likely than ruin.", 21, ink, 700)
for key, colour, description, dash in [('goal', mint, 'Reached $150', ''), ('bust', coral, 'Lost $100', 'stroke-dasharray="12 7"')]:
    pts = ' '.join(f'{x(i):.1f},{y(float(row[key])):.2f}' for i,row in enumerate(series, 1))
    svg.append(f'<polyline points="98,510 {pts}" fill="none" stroke="{colour}" stroke-width="5" {dash}/>')
    v = float(end[key])
    svg.append(f'<circle cx="938" cy="{y(v):.2f}" r="7" fill="{colour}"/>')
    label(966, y(v) + 10, f"{v:.2%}", 32, colour, 700)
    label(966, y(v) + 38, description)
rule(54, 570, 1146, 570)
label(54, 612, "At the cap, 2.47% have reached neither boundary. Their balances count in the mean.", 23, ink, 700)
label(54, 656, "Single zero, red pays even money. Start at $1, double after losses, reset after wins.", 21)
label(54, 687, "Stakes cannot exceed the balance or $500. Model probabilities only. Results rounded.", 21)
label(54, 748, "ProbaFrame    /    probaframe.com/research/betting-systems    /    CC BY 4.0", 21, mint)
svg.append('</g></svg>')
(root / 'roulette-check.svg').write_text('\n'.join(svg)+'\n')
