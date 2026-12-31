import Link from "next/link";

export default function NotFound() {
  return (
    <section className="blue plain short">
      <h1>Halaman ini tidak ada</h1>
      <p className="lead">
        <Link href="/">Buka peta harga</Link>
      </p>
    </section>
  );
}
