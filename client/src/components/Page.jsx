// The layout of every page: words on one side and a picture, if there is one, on the other.
export default function Page({ picture, children }) {
  return (
    <section className="page">
      <div className="words">{children}</div>
      {picture}
    </section>
  );
}
