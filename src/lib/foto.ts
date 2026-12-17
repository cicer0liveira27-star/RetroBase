/** Corta em quadrado (puxando para cima, onde fica o rosto) e reduz antes de enviar. */
export async function prepararFoto(arq: Blob, lado = 480): Promise<Blob> {
  const u = URL.createObjectURL(arq);
  try {
    const img = new Image();
    img.src = u;
    await img.decode();
    const m = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = c.height = lado;
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, lado, lado);
    x.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) * 0.2, m, m, 0, 0, lado, lado);
    return await new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("foto"))), "image/jpeg", 0.82));
  } finally {
    URL.revokeObjectURL(u);
  }
}
export const paraTexto = (b: Blob) =>
  new Promise<string>((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => erro(new Error("foto"));
    r.readAsDataURL(b);
  });
