import { iniciais } from '@/utils/format';

const cores = ['#B5532D', '#1478A0', '#B98A1E', '#4E8040', '#94507F', '#6B3A22', '#2B4C8C'];

function corPara(nome: string) {
  let h = 0;
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return cores[h % cores.length];
}

export function Avatar({ nome, tamanho = 36, foto }: { nome: string; tamanho?: number; foto?: string | null }) {
  if (foto) return <img src={foto} alt="" className="avatar" style={{ width: tamanho, height: tamanho, objectFit: 'cover' }} />;
  return (
    <span className="avatar" aria-hidden style={{ width: tamanho, height: tamanho, background: corPara(nome), fontSize: tamanho * 0.38 }}>
      {iniciais(nome)}
    </span>
  );
}
