#!/usr/bin/env python3
"""Monta o index.html unico do Fronteira Vermelha a partir de src/.

Sem dependencias (so biblioteca padrao). A ordem do MANIFEST e a ordem
historica de execucao do arquivo unico: os 21 blocos <script> originais
sao preservados (mesma semantica de hoisting/wrappers), e cada modulo
de src/ e um trecho contiguo e coerente de um desses blocos.

Uso:
  python3 tools/build.py            # gera ./index.html
  python3 tools/build.py --check    # falha se index.html difere do gerado
  python3 tools/build.py --out PATH # gera em outro caminho
"""
import argparse
import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# (bloco <script> original, arquivo) — bloco 0 = head/css/body.
MANIFEST = [
    (0, "src/ui/head.html"),
    (0, "src/ui/styles-base.css"),
    (0, "src/ui/styles-screens.css"),
    (0, "src/ui/styles-landscape.css"),
    (0, "src/ui/body.html"),
    (1, "src/core/bootstrap-camera-quality.js"),
    (1, "src/engine/animation-procedural.js"),
    (1, "src/core/audio.js"),
    (1, "src/world/world-obstacles.js"),
    (1, "src/data/balance-and-content.js"),
    (1, "src/data/builds-icons-consumables.js"),
    (1, "src/systems/temp-weapons.js"),
    (1, "src/engine/input.js"),
    (2, "src/systems/game-flow.js"),
    (2, "src/systems/combat.js"),
    (2, "src/systems/dynamic-events.js"),
    (2, "src/systems/side-missions.js"),
    (2, "src/systems/update-and-hazards.js"),
    (2, "src/ai/enemy-ai.js"),
    (2, "src/ui/hud.js"),
    (3, "src/world/run-map.js"),
    (4, "src/data/campaign-maps.js"),
    (4, "src/systems/ecosystem-abilities.js"),
    (4, "src/ai/campaign-ai-environment.js"),
    (4, "src/engine/campaign-render.js"),
    (5, "src/systems/mission-nodes.js"),
    (6, "src/ai/bosses-phase4.js"),
    (7, "src/engine/fx-pixelfx.js"),
    (8, "src/data/characters-meta.js"),
    (8, "src/systems/save-system.js"),
    (8, "src/systems/progression.js"),
    (9, "src/engine/input-gamepad.js"),
    (10, "src/engine/render-scene.js"),
    (10, "src/entities/sprites-characters.js"),
    (10, "src/entities/sprites-enemies.js"),
    (10, "src/entities/sprites-classic.js"),
    (10, "src/engine/render-entities.js"),
    (10, "src/engine/renderer.js"),
    (10, "src/core/game-loop.js"),
    (10, "src/ui/debug-panel.js"),
    (11, "src/ui/main-menu-guide.js"),
    (12, "src/core/debug-hooks.js"),
    (13, "src/world/explore-canon.js"),
    (14, "src/world/explore-content.js"),
    (15, "src/world/explore-world.js"),
    (16, "src/systems/explore-update.js"),
    (17, "src/world/explore-chunks-render.js"),
    (18, "src/ui/explore-map.js"),
    (19, "src/world/explore25.js"),
    (19, "src/world/explore-fase3.js"),
    (20, "src/systems/colheita-tutorial.js"),
    (21, "src/systems/colheita-arena.js"),
]

GENERATED_NOTE = ("<!-- GERADO por tools/build.py a partir de src/ — "
                  "nao edite este arquivo; edite o modulo em src/ e rode o build. -->\n")


def build() -> str:
    parts = []
    current_block = 0
    for block, rel in MANIFEST:
        path = ROOT / rel
        if not path.is_file():
            raise SystemExit(f"modulo ausente: {rel}")
        text = path.read_text(encoding="utf-8")
        if block == 0:
            if rel.endswith("head.html"):
                first, _, rest = text.partition("\n")
                parts.append(first + "\n" + GENERATED_NOTE + rest)
            elif rel.endswith(".css"):
                if rel.endswith("styles-base.css"):
                    parts.append("<style>\n")
                parts.append(text)
                if rel.endswith("styles-landscape.css"):
                    parts.append("</style>\n</head>\n")
            else:  # body.html
                parts.append(text)
            continue
        if "</script" in text.lower():
            raise SystemExit(f"{rel} contem </script> — quebraria o bloco gerado")
        if block != current_block:
            if current_block:
                parts.append("</script>\n")
            parts.append("<script>\n")
            current_block = block
        parts.append(f"/* [modulo: {rel}] */\n")
        parts.append(text)
        if not text.endswith("\n"):
            parts.append("\n")
    if current_block:
        parts.append("</script>\n")
    parts.append("</body>\n</html>\n")
    return "".join(parts)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--check", action="store_true",
                    help="nao escreve; falha se index.html difere do gerado")
    ap.add_argument("--out", default=str(ROOT / "index.html"))
    args = ap.parse_args()
    html = build()
    digest = hashlib.sha256(html.encode("utf-8")).hexdigest()[:16]
    if args.check:
        current = Path(args.out).read_text(encoding="utf-8")
        if current != html:
            print("index.html DIFERE do gerado a partir de src/ — rode tools/build.py")
            return 1
        print(f"ok: index.html == gerado de src/ ({len(html.encode())} bytes, sha256:{digest})")
        return 0
    Path(args.out).write_text(html, encoding="utf-8")
    print(f"gerado {args.out}: {len(html.encode())} bytes, "
          f"{html.count(chr(10))} linhas, sha256:{digest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
