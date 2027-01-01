// Persian text checks for slide sources (HTML / Markdown). Reports only; never rewrites text.

const LETTER = 'آ-ی';

// Closing tags and Markdown emphasis between a word and what follows it: "<b>سلام</b>", "**سلام**".
const CLOSING = '(?:</\\w+>|[*_])*';

// The same for spaces between words, but only tags that stay in the line of text: spaces next to
// block tags ("</td>  <td>", "</li>  <li>") never show on the page.
const INLINE = '(?:a|abbr|b|bdi|bdo|cite|del|dfn|em|font|i|ins|label|mark|q|s|small|span|strong|sub|sup|time|u)';
const INLINE_CLOSING = `(?:</${ INLINE }>|[*_])*`;
const INLINE_OPENING = `(?:<${ INLINE }(?:\\s[^>]*)?>|[*_«(])*`;

const RULES = [
	{
		id: 'arabic-yeh',
		pattern: /[يى]/g,
		message: 'Arabic yeh: use Persian «ی»',
		suggest: () => 'ی'
	},
	{
		id: 'arabic-kaf',
		pattern: /ك/g,
		message: 'Arabic kaf: use Persian «ک»',
		suggest: () => 'ک'
	},
	{
		id: 'zwnj-mi',
		// "می رود" → "می‌رود" (also "نمی")
		pattern: new RegExp( `(?<![${ LETTER }\\u200c])(ن?می) (?=[${ LETTER }])`, 'g' ),
		message: 'Space after «می»: use a zero-width non-joiner (نیم‌فاصله)',
		suggest: m => m[1] + '‌'
	},
	{
		id: 'zwnj-suffix',
		// "کتاب ها" → "کتاب‌ها", "بزرگ ترین" → "بزرگ‌ترین"
		pattern: new RegExp( `(?<=[${ LETTER }]) (ها|های|هایی|هایم|هایت|هایش|ترین|تر)(?![${ LETTER }\\u200c])`, 'g' ),
		message: 'Space before suffix: use a zero-width non-joiner (نیم‌فاصله)',
		suggest: m => '‌' + m[1]
	},
	{
		id: 'zwnj-yeh',
		// "خانه ی" → "خانه‌ی"
		pattern: new RegExp( `(?<=ه) ی(?![${ LETTER }\\u200c])`, 'g' ),
		message: 'Space before «ی»: use a zero-width non-joiner (نیم‌فاصله)',
		suggest: () => '‌ی'
	},
	{
		id: 'latin-punctuation',
		// "سلام, خوبی?" → "سلام، خوبی؟"
		pattern: new RegExp( `(?<=[${ LETTER }])[,;?]`, 'g' ),
		message: 'Latin punctuation after Persian text: use «،» «؛» «؟»',
		suggest: m => ( { ',': '،', ';': '؛', '?': '؟' } )[ m[0] ]
	},
	{
		id: 'space-before-punctuation',
		// "سلام ، خوبی ؟" → "سلام، خوبی؟"
		// Latin marks count only after Persian text, so "(English) !" and "[link](url) !" are not reported,
		// and only at the end of a word, because code and Markdown use them too (".fragment", "![…]", "?print-pdf").
		pattern: new RegExp( `(?<=[${ LETTER }۰-۹»)]${ CLOSING }) +([،؛؟])|(?<=[${ LETTER }۰-۹»]\\)?${ CLOSING }) +([.,;:?!])(?=\\s|<|$)`, 'g' ),
		message: 'Space before punctuation: remove it',
		suggest: m => m[1] || m[2]
	},
	{
		id: 'double-space',
		// "سلام  دنیا" → "سلام دنیا"
		// Only between Persian words on one line, so indentation, table cells and the two spaces
		// that end a Markdown line are not reported.
		pattern: new RegExp( `(?<=(?:[${ LETTER }۰-۹»،؛؟]|[${ LETTER }][.:!])${ INLINE_CLOSING }) {2,}(?=${ INLINE_OPENING }[${ LETTER }۰-۹])`, 'gi' ),
		message: 'More than one space between words: use one',
		suggest: () => ' '
	},
	{
		id: 'mixed-digits',
		// One number written with two digit sets, e.g. "۱4".
		pattern: /(?=[0-9۰-۹٠-٩]*[0-9])(?=[0-9۰-۹٠-٩]*[۰-۹٠-٩])[0-9۰-۹٠-٩]{2,}/g,
		message: 'Number mixes Latin and Persian/Arabic digits',
		suggest: m => m[0].replace( /[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d] ).replace( /[٠-٩]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d.charCodeAt( 0 ) - 0x0660] )
	},
	{
		id: 'arabic-digits',
		pattern: /[٠-٩]+/g,
		message: 'Arabic-Indic digits: Persian uses ۰۱۲۳۴۵۶۷۸۹',
		suggest: m => m[0].replace( /[٠-٩]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d.charCodeAt( 0 ) - 0x0660] )
	}
];

// Left alone: fenced and inline Markdown code, <pre>, <code>, <script>, <style>, elements in another
// language (lang="ar", lang="en"…), and <!-- reveal-rtl-lint-disable --> … <!-- reveal-rtl-lint-enable -->.
// shortcut: lang="…" matching does not handle the same tag nested inside itself; fine for slides.
const CODE = /```[\s\S]*?```|`[^`\n]*`|<(pre|code|script|style)\b[\s\S]*?<\/\1>|<(\w+)\b[^>]*\blang=["'](?!fa)[^"']*["'][^>]*>[\s\S]*?<\/\2>|<!--\s*reveal-rtl-lint-disable\s*-->[\s\S]*?(<!--\s*reveal-rtl-lint-enable\s*-->|$)/gi;

// Replace code with a placeholder character (newlines kept) so line/column numbers stay right.
// Not with spaces: the rules about spaces would report them.
function maskCode( text ) {
	return text.replace( CODE, block => block.replace( /[^\n]/g, '\ufffc' ) );
}

/**
 * Returns [ { line, column, rule, message, found, suggestion } ], 1-based line/column.
 */
export function lintPersian( text ) {
	const masked = maskCode( text );
	const lineStarts = [ 0 ];
	for( let i = 0; i < masked.length; i++ ) if( masked[i] === '\n' ) lineStarts.push( i + 1 );
	const position = index => {
		let line = lineStarts.length - 1;
		while( lineStarts[ line ] > index ) line--;
		return { line: line + 1, column: index - lineStarts[ line ] + 1 };
	};

	const issues = [];
	for( const rule of RULES ) {
		for( const match of masked.matchAll( rule.pattern ) ) {
			issues.push( { ...position( match.index ), rule: rule.id, message: rule.message, found: match[0], suggestion: rule.suggest( match ) } );
		}
	}
	return issues.sort( ( a, b ) => a.line - b.line || a.column - b.column );
}
