export type Screen =
	| "home"
	| "start"
	| "invite"
	| "answer"
	| "plan"
	| "loading"
	| "venues"
	| "split"
	| "edit"
	| "privacy";

type Entry = { sceneonPages: Screen[]; sceneonEpoch: string };

function pagesFrom(state: unknown): Screen[] | undefined {
	const pages = (state as Partial<Entry> | null)?.sceneonPages;
	return Array.isArray(pages) && pages[0] === "home" ? pages : undefined;
}

// The browser history and the visible page stack advance together. Completing
// a plan unwinds the temporary form pages before adding the saved plan.
export class PageHistory {
	private pages: Screen[];
	private epoch: string = crypto.randomUUID();
	private pending?: { screen: Screen; url: string };
	private changed?: (screen: Screen) => void;

	constructor(initial: Screen) {
		const existing = pagesFrom(history.state);
		if (existing) {
			this.pages = existing;
			this.epoch = (history.state as Entry).sceneonEpoch || this.epoch;
			return;
		}
		this.pages = ["home"];
		const url = location.pathname + location.search + location.hash;
		this.replace("/");
		if (initial !== "home") this.push(initial, url);
	}

	get current() {
		return this.pages[this.pages.length - 1];
	}

	get previous() {
		return this.pages[this.pages.length - 2] || "home";
	}

	private push(screen: Screen, url: string) {
		this.pages = [...this.pages, screen];
		history.pushState(this.entry(), "", url);
	}

	private entry(): Entry {
		return { sceneonPages: this.pages, sceneonEpoch: this.epoch };
	}

	private replace(url: string) {
		history.replaceState(this.entry(), "", url);
	}

	listen(changed: (screen: Screen) => void) {
		this.changed = changed;
		const pop = (event: PopStateEvent) => {
			const incoming = pagesFrom(event.state) || ["home"];
			// Discard forward entries from a form that has already been submitted.
			if (event.state?.sceneonEpoch !== this.epoch && incoming.length > 1) {
				this.pending = { screen: "home", url: "/" };
				history.go(1 - incoming.length);
				return;
			}
			this.pages = incoming;
			if (this.pending) {
				const { screen, url } = this.pending;
				this.pending = undefined;
				this.pages = ["home"];
				this.epoch = crypto.randomUUID();
				this.replace("/");
				if (screen !== "home") this.push(screen, url);
			}
			changed(this.current);
		};
		window.addEventListener("popstate", pop);
		return () => {
			this.changed = undefined;
			window.removeEventListener("popstate", pop);
		};
	}

	go(screen: Screen, url: string, replace = false) {
		if (this.pending) return;
		if (screen === this.current) {
			this.replace(url);
		} else if (replace && this.pages.length > 1) {
			this.pages = [...this.pages.slice(0, -1), screen];
			this.replace(url);
		} else this.push(screen, url);
		this.changed?.(screen);
	}

	root(screen: Screen, url: string) {
		if (this.pending) return;
		if (this.pages.length > 1) {
			this.pending = { screen, url };
			history.go(1 - this.pages.length);
		} else {
			this.epoch = crypto.randomUUID();
			this.replace("/");
			if (screen !== "home") this.push(screen, url);
			this.changed?.(screen);
		}
	}

	back() {
		if (this.pages.length > 1 && !this.pending) history.back();
	}
}
