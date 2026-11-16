"""The chains we import. Adding one: a line here, and its id in the gateway's CHAINS list."""
import mishnat_yosef_source
import netiv_hesed_source
from bina_source import BinaSource
import shufersal_source
from cerberus_source import CerberusSource

CHAINS = {
    "shufersal": lambda: shufersal_source,
    "osherad": lambda: CerberusSource("osherad", "7290103152017", "אושר עד"),
    "mishnatyosef": lambda: mishnat_yosef_source,
    "ramilevy": lambda: CerberusSource("RamiLevi", "7290058140886", "רמי לוי"),
    "maayan2000": lambda: BinaSource("maayan2000", "7290058159628", "מעיין אלפיים"),
    # Reachable only from an address in Israel: read through the Tel Aviv relay (Cloud Run, me-west1).
    "netivhesed": lambda: netiv_hesed_source,
    # Used only for dry-run checks of the shared-server reader; not uploaded.
    "tivtaam": lambda: CerberusSource("TivTaam", "7290873255550", "טיב טעם"),
}


def get(name):
    if name not in CHAINS:
        raise SystemExit("Unknown chain: " + name)
    return CHAINS[name]()
