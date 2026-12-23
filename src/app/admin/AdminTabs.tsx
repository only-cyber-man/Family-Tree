import Link from "next/link";
import s from "./admin.module.css";

export const AdminTabs = ({ current }: { current: "trees" | "gifts" }) => (
	<nav className={s.tabs} aria-label="Admin">
		{([["trees", "/admin", "Trees"], ["gifts", "/admin/gifts", "Gifts"]] as const).map(([id, href, label]) => (
			<Link key={id} href={href} aria-current={current === id ? "page" : undefined}>
				{label}
			</Link>
		))}
	</nav>
);
