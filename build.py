from base64 import b64encode
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "src"


def read_source(filename):
    return (SOURCE / filename).read_text(encoding="utf-8")


def data_uri(path, content_type):
    data = b64encode(path.read_bytes()).decode("ascii")
    return f"data:{content_type};base64,{data}"


def build_styles():
    font = data_uri(SOURCE / "assets" / "inter.woff2", "font/woff2")
    photo = data_uri(SOURCE / "assets" / "hero.webp", "image/webp")
    icon = data_uri(ROOT / "icons" / "icon-192.png", "image/png")
    base_styles = read_source("styles.css")
    base_styles = base_styles.replace("./assets/inter.woff2", font)
    base_styles = base_styles.replace("url('./assets/hero.webp')", "var(--pilot-hero-photo)")
    base_styles = f":root {{ --pilot-hero-photo: url('{photo}'); --pilot-app-logo: url('{icon}'); }}\n" + base_styles
    extra_styles = ("workflow.css", "pilot.css", "parts.css", "audit-ui.css")
    styles = "\n".join([base_styles] + [read_source(name) for name in extra_styles])
    license_text = read_source("licenses/Inter-OFL.txt").replace("-->", "-- >")
    return (
        '  <meta http-equiv="Content-Security-Policy" content="default-src \'none\'; '
        "img-src 'self' data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; "
        "manifest-src 'self'; worker-src 'self'; child-src 'self'; "
        'base-uri \'none\'; form-action \'none\'">\n'
        f'  <link rel="icon" type="image/png" href="{icon}">\n'
        f"  <!-- Inter font license\n{license_text}  -->\n"
        f"  <style>\n{styles}\n  </style>"
    )


def build_script():
    schema = re.sub(r"^export ", "", read_source("form-schema.mjs"), flags=re.MULTILINE)
    app, imports_removed = re.subn(
        r"^import .*['\"]\./form-schema\.mjs['\"];\s*\n",
        "",
        read_source("app.js"),
        flags=re.MULTILINE,
    )
    if imports_removed != 1:
        raise ValueError("Expected one form schema import in app.js.")
    js = "\n".join((
        read_source("demo.js"),
        read_source("local-store.js"),
        read_source("notifications.js"),
        read_source("pdf-report.js"),
        read_source("install.js"),
        read_source("audit-ui.js"),
        read_source("parts-ui.js"),
        "(function () {",
        "'use strict';",
        schema,
        app,
        "})();",
    ))
    if re.search(r"</script", js, re.IGNORECASE):
        raise ValueError("JavaScript source contains a literal script end tag.")
    return f"  <script>\n{js}\n  </script>"


def main():
    html = read_source("index.template.html")
    for marker, replacement in (
        ("  <!-- PILOT_STYLES -->", build_styles()),
        ("  <!-- PILOT_SCRIPT -->", build_script()),
    ):
        if html.count(marker) != 1:
            raise ValueError(f"Invalid template marker: {marker}")
        html = html.replace(marker, replacement, 1)
    destination = ROOT / "index.html"
    destination.write_bytes(html.encode("utf-8"))
    print(f"Generated {destination.name} ({destination.stat().st_size:,} bytes).")


if __name__ == "__main__":
    main()
