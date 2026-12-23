"use client";

export const Gone = ({ title, body, retry }: { title: string; body: string; retry?: string }) => (
	<main className="page-center" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 24, textAlign: "center" }}>
		<h1 style={{ fontSize: 30 }}>{title}</h1>
		<p style={{ maxWidth: "44ch", color: "var(--ink2)", lineHeight: 1.55 }}>{body}</p>
		{retry ? (
			<button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
				{retry}
			</button>
		) : null}
	</main>
);
