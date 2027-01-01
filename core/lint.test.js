import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintPersian } from './lint.js';

const rules = text => lintPersian( text ).map( i => i.rule );

test( 'flags Arabic letters, missing ZWNJ and digit problems', () => {
	assert.deepEqual( rules( 'كتابي' ), [ 'arabic-kaf', 'arabic-yeh' ] );
	assert.deepEqual( rules( 'او می رود' ), [ 'zwnj-mi' ] );
	assert.deepEqual( rules( 'نمی دانم' ), [ 'zwnj-mi' ] );
	assert.deepEqual( rules( 'کتاب ها و بزرگ ترین' ), [ 'zwnj-suffix', 'zwnj-suffix' ] );
	assert.deepEqual( rules( 'سال ۱4۰۴' ), [ 'mixed-digits' ] );
	assert.deepEqual( rules( 'سال ١٤٠٤' ), [ 'arabic-digits' ] );
} );

test( 'clean Persian passes', () => {
	assert.deepEqual( lintPersian( 'می‌رود، کتاب‌ها، بزرگ‌ترین، سال ۱۴۰۴ و 2026، کیمیا' ), [] );
	// "می" inside a word is fine
	assert.deepEqual( lintPersian( 'سیمین' ), [] );
} );

test( 'flags a space before the ezafe «ی» after «ه»', () => {
	for( const text of [ 'خانه ی من', 'نامه ی او', 'بزرگ‌ترین خانه ی شهر' ] ) assert.deepEqual( rules( text ), [ 'zwnj-yeh' ], text );
	assert.equal( lintPersian( 'خانه ی من' )[0].suggestion, '‌ی' );
	const clean = [ 'خانه‌ی من', 'خانه یک', 'به یاد', 'نامه‌ای', 'می‌رود', 'کتاب‌ها', 'سیمین' ];
	for( const text of clean ) assert.deepEqual( rules( text ), [], text );
} );

test( 'flags Latin punctuation after Persian text only', () => {
	const issues = lintPersian( 'سلام, خوبی? بله; hello, world?' );
	assert.deepEqual( issues.map( i => i.rule ), Array( 3 ).fill( 'latin-punctuation' ) );
	assert.deepEqual( issues.map( i => i.suggestion ), [ '،', '؟', '؛' ] );
	assert.deepEqual( lintPersian( 'سلام، خوبی؟ بله؛' ), [] );
} );

test( 'flags a space before punctuation in Persian text', () => {
	const issues = lintPersian( 'سلام ، خوبی ؟ سال ۱۴۰۴ . «بله» !' );
	assert.deepEqual( issues.map( i => i.rule ), Array( 4 ).fill( 'space-before-punctuation' ) );
	assert.deepEqual( issues.map( i => i.suggestion ), [ '،', '؟', '.', '!' ] );
	assert.deepEqual( rules( '<p>پایان .</p>' ), [ 'space-before-punctuation' ] );
	assert.deepEqual( lintPersian( 'سلام، خوبی؟ hello , world !' ), [] );
	// Masked code, class names, images, addresses, emoticons and ellipses are fine
	assert.deepEqual( lintPersian( 'تابع `x`، کلاس .fragment و عکس ![نما](a.png) با ?print-pdf :) ...' ), [] );
} );

test( 'space before punctuation: brackets, tags and emphasis', () => {
	const flagged = [ 'متن (فارسی) !', 'متن (English) ،', '[پیوند](https://example.com) ،', '<b>سلام</b> ،', '<b><i>سلام</i></b> .', '**سلام** ؟', '(<em>سلام</em>) ،' ];
	for( const text of flagged ) assert.deepEqual( rules( text ), [ 'space-before-punctuation' ], text );
	const clean = [ '(English) !', '[link](https://example.com) !', '<b>hello</b> .', '**hello** ?', 'تابع <code>x</code> ،', '<b>سلام</b>، **سلام**؟' ];
	for( const text of clean ) assert.deepEqual( rules( text ), [], text );
} );

test( 'flags more than one space between Persian words', () => {
	const flagged = [ 'سلام  دنیا', 'سلام   دنیا', 'سلام،  دنیا', 'تمام شد.  بعد', 'سال  ۱۴۰۴', '«بله»  گفت', 'گفت  «بله»', '<b>سلام</b>  دنیا', 'سلام  <b class="x">دنیا</b>', '**سلام**  **دنیا**' ];
	for( const text of flagged ) assert.deepEqual( rules( text ), [ 'double-space' ], text );
	assert.equal( lintPersian( 'سلام  دنیا' )[0].suggestion, ' ' );
	// Line breaks, indentation, tables, Latin text and masked code are fine
	const clean = [ 'سلام دنیا', 'سلام  \nدنیا', '<p>\n    سلام\n    دنیا\n</p>', '| سلام  | دنیا  |', 'hello  world', 'تابع `x` را', 'تابع <code>x</code> را', 'واژه <span lang="en">word</span> را', 'سلام <!-- reveal-rtl-lint-disable -->x  y<!-- reveal-rtl-lint-enable --> دنیا' ];
	for( const text of clean ) assert.deepEqual( rules( text ), [], text );
} );

test( 'spaces next to block tags are fine, next to inline tags are not', () => {
	const clean = [ '<td>سلام</td>  <td>دنیا</td>', '<li>سلام</li>  <li>دنیا</li>', '<p>سلام</p>  <p class="x">دنیا</p>', '<div>سلام</div>  دنیا', 'سلام  <div>دنیا</div>', '<td><b>سلام</b></td>  <td><b>دنیا</b></td>', 'سلام  <br>دنیا' ];
	for( const text of clean ) assert.deepEqual( rules( text ), [], text );
	const flagged = [ '<b>سلام</b>  دنیا', '<td>سلام  دنیا</td>', '<li><a href="#">سلام</a>  <em>دنیا</em></li>', '<SPAN>سلام</SPAN>  دنیا' ];
	for( const text of flagged ) assert.deepEqual( rules( text ), [ 'double-space' ], text );
} );

test( 'space before punctuation: more than one space', () => {
	for( const text of [ 'سلام  ،', 'سلام   ؟', '<b>سلام</b>  .' ] ) assert.deepEqual( rules( text ), [ 'space-before-punctuation' ], text );
	assert.equal( lintPersian( 'سلام  ،' )[0].suggestion, '،' );
	assert.deepEqual( rules( 'تابع `x`، تابع `x` ، سلام  .fragment' ), [] );
} );

test( 'code is skipped and positions are 1-based', () => {
	const text = 'خط اول\n```js\nconst ي = 1;\n```\n<code>ك</code> `ي`\nکتاب ها';
	const issues = lintPersian( text );
	assert.equal( issues.length, 1 );
	assert.deepEqual( { line: issues[0].line, column: issues[0].column, rule: issues[0].rule }, { line: 6, column: 5, rule: 'zwnj-suffix' } );
	assert.equal( issues[0].suggestion, '‌ها' );
} );

test( 'other-language elements and disable comments are skipped', () => {
	assert.deepEqual( lintPersian( '<p lang="ar">كتاب عربي ١٢٣</p> <span lang="fa">كتاب</span>' ).map( i => i.found ), [ 'ك' ] );
	assert.deepEqual( lintPersian( '<!-- reveal-rtl-lint-disable -->كي<!-- reveal-rtl-lint-enable --> ي' ).length, 1 );
} );

test( 'suggestions', () => {
	const [ mixed ] = lintPersian( '۱4' );
	assert.equal( mixed.suggestion, '۱۴' );
	const [ mi ] = lintPersian( 'می رود' );
	assert.equal( mi.suggestion, 'می‌' );
} );
