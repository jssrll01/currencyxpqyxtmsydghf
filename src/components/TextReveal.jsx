export default function TextReveal({ text, as: Tag = 'span', className = '' }) {
  const words = String(text).split(' ');
  return (
    <Tag className={`reveal ${className}`} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="reveal-word" aria-hidden="true" style={{ '--i': i }}>
          {w}{i < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </Tag>
  );
}
