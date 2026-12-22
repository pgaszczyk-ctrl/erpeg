// Only called by the standalone build-map process. ClipperOffset constructs
// Clipper instances internally, so the two hooks must also cover those.
// Keep the original algorithm for any other version of the library.
export function batchMapSweep(lib) {
  if (lib.version !== '6.4.2.2') return;
  const proto = lib.Clipper.prototype;
  const reset = proto.Reset;
  // The original linked-list insertion places equal heights newest first.
  // Prepend now, then stable-sort once just before the scan begins.
  proto.InsertLocalMinima = function (lm) {
    lm.Next = this.m_MinimaList;
    this.m_MinimaList = lm;
  };
  proto.Reset = function () {
    const nodes = [];
    for (let lm = this.m_MinimaList; lm; lm = lm.Next) nodes.push(lm);
    nodes.sort((a, b) => b.Y - a.Y);
    this.m_MinimaList = nodes[0] ?? null;
    for (let i = 0; i < nodes.length; i++) nodes[i].Next = nodes[i + 1] ?? null;

    // Reset visits heights in descending order. Append distinct heights in
    // O(1) instead of walking the list for each one. Later edge events can
    // arrive out of order and must use Clipper's normal insertion again.
    let tail;
    this.InsertScanbeam = function (y) {
      if (tail?.Y === y) return;
      const next = new lib.Scanbeam();
      next.Y = y;
      if (tail) tail.Next = next;
      else this.m_Scanbeam = next;
      tail = next;
    };
    try { reset.call(this); } finally { delete this.InsertScanbeam; }
  };
}
