export default function DraftChoice({ draft }) {
  if (!draft.conflict) return null
  return <section className="uni-panel">
    <h3>This activity has a different saved version.</h3>
    <details><summary>Compare synced version</summary><pre>{draft.conflict.value}</pre></details>
    <div className="uni-row">
      <button className="uni-btn uni-alt" onClick={() => draft.resolve(true)}>Use synced version</button>
      <button className="uni-btn" onClick={() => draft.resolve(false)}>Keep this tab’s edits</button>
    </div>
  </section>
}
