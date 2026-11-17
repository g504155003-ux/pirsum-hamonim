"""After the chain imports: give new products a category (תחום). One call, so parallel imports never wait on it."""
import sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from sync_chain import Gateway  # noqa: E402

print(Gateway().call({"action": "refresh_categories"}))
