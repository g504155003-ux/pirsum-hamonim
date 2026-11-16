"""The chains we import. Adding one: a line here, and its id in the gateway's CHAINS list."""
import mishnat_yosef_source
import netiv_hesed_source
import shufersal_source
from cerberus_source import CerberusSource

CHAINS = {
    "shufersal": lambda: shufersal_source,
    "osherad": lambda: CerberusSource("osherad", "7290103152017", "אושר עד"),
    "mishnatyosef": lambda: mishnat_yosef_source,
    "ramilevy": lambda: CerberusSource("RamiLevi", "7290058140886", "רמי לוי"),
    # Reachable only from an address in Israel, so not part of the hosted schedule yet.
    "netivhesed": lambda: netiv_hesed_source,
    # Used only for dry-run checks of the shared-server reader; not uploaded.
    "tivtaam": lambda: CerberusSource("TivTaam", "7290873255550", "טיב טעם"),
}


def get(name):
    if name not in CHAINS:
        raise SystemExit("Unknown chain: " + name)
    return CHAINS[name]()
