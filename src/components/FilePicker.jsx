import { useRef } from 'react';
import Button from './Button.jsx';

const MAX = 5 * 1024 * 1024;

function readText(file) {
  if (file.text) return file.text();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

// onFile(text | null, file, error)  error: null | 'too_large' | 'read_failed'
export default function FilePicker({ accept, onFile, children, icon, variant = 'secondary', block = false }) {
  const ref = useRef(null);
  const onChange = async (e) => {
    const input = e.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (file.size > MAX) { onFile(null, file, 'too_large'); return; }
    try {
      onFile(await readText(file), file, null);
    } catch (err) {
      onFile(null, file, 'read_failed');
    }
  };
  return (
    <>
      <Button variant={variant} icon={icon} block={block} onClick={() => { if (ref.current) ref.current.click(); }}>{children}</Button>
      <input ref={ref} type="file" accept={accept} hidden onChange={onChange} />
    </>
  );
}
