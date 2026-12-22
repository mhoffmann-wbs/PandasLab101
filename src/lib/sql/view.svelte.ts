// The pandas ↔ SQL toggle: whether modules show the SQL equivalent next to the pandas code.
// Persisted in localStorage. Read `sqlView.on` in components; the layout calls `sqlView.load()`
// once on the client (prerendered pages start with the toggle off).

const KEY = 'sql-view';
let on = $state(false);

export const sqlView = {
	get on(): boolean {
		return on;
	},
	set(value: boolean) {
		on = value;
		try {
			localStorage.setItem(KEY, value ? 'on' : 'off');
		} catch {
			// Storage can be unavailable (private mode); the choice still holds for this page view.
		}
	},
	load() {
		try {
			on = localStorage.getItem(KEY) === 'on';
		} catch {
			// See above.
		}
	}
};
