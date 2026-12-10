import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap" style={{ padding: '100px 24px', textAlign: 'center' }}>
      <p className="eyebrow">404</p>
      <h1 style={{ fontSize: 40, margin: '12px 0' }}>This page took a wrong turn.</h1>
      <p className="lead" style={{ margin: '0 auto 28px' }}>The car or page you&apos;re looking for isn&apos;t here.</p>
      <Link href="/fleet" className="btn btn-primary">See all cars</Link>
    </div>
  );
}
