"use client";
export default function PrintButton() {
  return (
    <button className="btn-primary py-2" onClick={() => window.print()}>
      🖨️ اطبع
    </button>
  );
}
