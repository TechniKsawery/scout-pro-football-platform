// Raport PDF w wersji demo. Backend składa go w pdfkit; tutaj strona jest rysowana na canvasie
// i osadzana w PDF jako obraz, dzięki czemu polskie znaki działają bez dołączania fontów.
import type { DemoPlayer, DemoReport, DemoUser } from './data';

const PAGE = { width: 595, height: 842 }; // A4 w punktach
const SCALE = 2;
const MARGIN = 50;

function drawPage(player: DemoPlayer, report: DemoReport, author?: DemoUser): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE.width * SCALE;
  canvas.height = PAGE.height * SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, PAGE.width, PAGE.height);

  let y = 70;
  const write = (text: string, { size = 11, color = '#334155', weight = 400, x = MARGIN } = {}) => {
    ctx.font = `${weight} ${size}px "DejaVu Sans", Arial, sans-serif`;
    ctx.fillStyle = color;
    let line = '';
    for (const word of text.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > PAGE.width - MARGIN - x) {
        ctx.fillText(line, x, y);
        y += size * 1.45;
        line = word;
      } else {
        line = next;
      }
    }
    ctx.fillText(line, x, y);
    y += size * 1.45;
  };
  const heading = (text: string) => {
    y += 14;
    write(text, { size: 15, color: '#0f766e', weight: 700 });
    y += 2;
  };

  write('SCOUT PRO', { size: 24, color: '#022c22', weight: 700 });
  write('Raport scoutingowy', { size: 12, color: '#0f766e' });

  heading(`${player.firstName} ${player.lastName}`);
  write(`Pozycja: ${player.position} · Wiek: ${player.age} · Wzrost: ${player.height} cm`);
  write(`Klub: ${player.club} · Narodowość: ${player.nationality}`);

  heading('Oceny (1–20)');
  const ratings: [string, number][] = [
    ['Technika', player.technique], ['Szybkość', player.speed], ['Fizyczność', player.physicality],
    ['Kreatywność', player.creativity], ['Mentalność', player.mentality],
  ];
  for (const [label, value] of ratings) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(170, y - 9, 250, 9);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(170, y - 9, (250 * value) / 20, 9);
    ctx.font = '700 11px Arial, sans-serif';
    ctx.fillText(String(value), 430, y);
    write(label);
    y += 3;
  }

  heading('Mocne strony');
  write(report.strengths);
  heading('Słabe strony');
  write(report.weaknesses);
  heading('Wnioski');
  write(`Potencjał: ${report.potential} · Rekomendacja: ${report.recommendation}`);

  if (report.aiDescription || report.aiComparison || report.aiDevelopmentSuggestion) {
    heading('Analiza AI');
    if (report.aiDescription) write(report.aiDescription);
    if (report.aiComparison) write(`Podobni zawodnicy: ${report.aiComparison}`);
    if (report.aiDevelopmentSuggestion) write(`Rozwój: ${report.aiDevelopmentSuggestion}`);
  }

  y = PAGE.height - 60;
  write(`Autor: ${author?.name ?? 'nieznany'} · Data: ${new Date(report.createdAt).toLocaleDateString('pl-PL')}`, { size: 9, color: '#64748b' });
  return canvas;
}

export async function reportPdf(player: DemoPlayer, report: DemoReport, author?: DemoUser): Promise<Blob> {
  const canvas = drawPage(player, report, author);
  const jpeg = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Nie udało się utworzyć PDF'))), 'image/jpeg', 0.92));

  const page = `q ${PAGE.width} 0 0 ${PAGE.height} 0 0 cm /Im0 Do Q`;
  const objects: BlobPart[][] = [
    ['<< /Type /Catalog /Pages 2 0 R >>'],
    ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`],
    [`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`, jpeg, '\nendstream'],
    [`<< /Length ${page.length} >>\nstream\n${page}\nendstream`],
  ];

  const parts: BlobPart[] = ['%PDF-1.4\n'];
  const offsets: number[] = [];
  const size = () => new Blob(parts).size;
  objects.forEach((body, index) => {
    offsets.push(size());
    parts.push(`${index + 1} 0 obj\n`, ...body, '\nendobj\n');
  });
  const xref = size();
  parts.push(
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`,
    ...offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`,
  );
  return new Blob(parts, { type: 'application/pdf' });
}
