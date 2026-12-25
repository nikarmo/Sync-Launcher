function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Red dot with the name of the destination above it. */
export const destinationHtml = (name: string) => `
      <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
        <div style="padding:2px 8px;margin-bottom:4px;border-radius:6px;background:rgba(10,14,22,0.88);color:#ffffff;font-size:11px;font-weight:700;max-width:156px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:1px solid rgba(255,255,255,0.22);box-shadow:0 2px 6px rgba(0,0,0,0.4);">
          ${escapeHtml(name)}
        </div>
        <div style="width:16px;height:16px;border-radius:9999px;background:#dc2626;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>
      </div>
    `;
