"""After the chain imports: give new products a category (תחום) and refresh merges, then refresh the lists of
products that have prices today, one chain per call (only chains with a new run), so every call stays short."""
import sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from sync_chain import Gateway  # noqa: E402

gateway = Gateway()
print(gateway.call({"action": "refresh_categories"}))
for _ in range(30):                                   # 12 chains today; a safety bound, not a target
    result = gateway.call({"action": "refresh_live"})
    print(result)
    if not result.get("remaining"):
        break
