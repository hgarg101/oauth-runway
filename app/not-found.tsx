import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap run">
      <h1>No guide here yet</h1>
      <p className="muted" style={{ marginTop: 16 }}>
        This link points at a guide that does not exist. Go to the library and ask for the app by name.
      </p>
      <p style={{ marginTop: 24 }}>
        <Link className="btn" href="/">
          Open the library
        </Link>
      </p>
    </div>
  );
}
