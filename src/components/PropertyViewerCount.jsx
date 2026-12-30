import { usePropertyViewerCount } from "../hooks/usePropertyViewerCount";

export default function PropertyViewerCount({ propertyId, eligible, isLowest, track = false }) {
  const { count, mode } = usePropertyViewerCount({ propertyId, eligible, isLowest, track });
  const visible = Number.isInteger(count) && count > 0;
  return (
    <div className={`property-viewer-count${visible ? "" : " is-hidden"}`} aria-hidden={!visible}>
      <span className="property-viewer-dot" aria-hidden="true" />
      <span>{count} {count === 1 ? "person" : "people"} viewing now</span>
      {mode === "demo" && <small>Demo activity</small>}
    </div>
  );
}
