import Image from 'next/image';

export default function Portrait({ src, name, eager = false }: {
  src?: string | null; name: string; eager?: boolean;
}) {
  if (src && src !== '/faculty.png') {
    return <Image src={src} alt={name} fill loading={eager ? 'eager' : 'lazy'}
      sizes="(max-width: 768px) 90vw, 400px" className="object-cover faculty-card-image" />;
  }
  const parts = name.replace(/[().]/g, ' ').trim().split(/\s+/).filter(word => !/^(prof|dr|mr|mrs|ms)$/i.test(word));
  const initials = parts.length > 1 ? parts[0][0] + parts[parts.length-1][0] : parts[0]?.[0];
  return <div className="portrait" aria-hidden="true" data-tone={name.length % 3}>
    <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth=".45">
      {[0, 60, 120].map(angle => <ellipse key={angle} cx="100" cy="100" rx="40" ry="95" transform={'rotate(' + angle + ' 100 100)'} />)}
    </svg>
    <span>{initials?.toUpperCase()}</span>
  </div>;
}
