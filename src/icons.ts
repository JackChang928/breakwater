const paths: Record<string, string> = {
	fire: "M3 15 17 1 23 1 23 7 9 21Z M14 5 19 10 M5 13 11 19 M1 18 6 23",
	heavy:
		"M6 16 10 6 19 2 22 5 18 14 8 18Z M9 8 4 9 2 14 7 13 M16 15 15 20 10 22 11 17 M5 19 2 22 M14 7 17 10",
	boost: "M2 6 10 12 2 18 M9 6 17 12 9 18 M16 6 23 12 16 18",
	rise: "M4 10 12 3 20 10 M4 16 12 9 20 16 M6 21H18",
	guard: "M12 2 21 5 20 14 17 19 12 22 7 19 4 14 3 5Z M12 6V18",
	blade: "M7 14 17 4 22 2 20 8 10 17 M5 12 12 19 M3 21 8 16",
	lock: "M9 3H3V9 M15 3H21V9 M3 15V21H9 M15 21H21V15 M12 7 17 12 12 17 7 12Z",
	order: "M7 12 12 4 17 12 12 10Z M2 20 6 14 10 20 M14 20 18 14 22 20",
	use: "M3 8 12 3 21 8 21 17 12 22 3 17Z M3 8 12 13 21 8 M12 13V22",
	sound: "M2 9H6L12 4V20L6 15H2Z M16 8Q20 12 16 16 M19 5Q26 12 19 19",
	mute: "M2 9H6L12 4V20L6 15H2Z M16 9 22 15 M16 15 22 9",
};
export function icon(key: string) {
	return (
		'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
		paths[key] +
		'"/></svg>'
	);
}
