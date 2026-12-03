import MultiPicker from "./MultiPicker";

// A drop-down list of chains with check boxes. An empty selection means "all chains".
export default function ChainPicker({ chains, value, onChange, label, allLabel = "כל הרשתות" }) {
  const items = chains.map(c => ({ value: c.chain_id, label: c.name, hint: c.stores != null ? `${c.stores} סניפים` : "" }));
  return <MultiPicker items={items} value={value} onChange={onChange} label={label} allLabel={allLabel} noun="רשתות" searchable={chains.length > 12} />;
}
