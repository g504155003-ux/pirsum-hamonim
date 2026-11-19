"""After the chain imports: give new products a category (תחום) and refresh merges, then rebuild the lists of
cards that have prices today (per chain and sub-chain). Separate calls, so each stays well within the time limits."""
import sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from sync_chain import Gateway  # noqa: E402

print(Gateway().call({"action": "refresh_categories"}))
print(Gateway().call({"action": "refresh_live"}))
