// Builds the battery of inputs for one shape.
//
// Each test answers a question a competitive programmer would ask: does it
// overflow at the limits, does it survive the smallest case, does it reset
// global state between test cases, does it finish on the biggest input. The
// `why` field is shown to the user, so a test is never a mystery.
//
// Everything here is deterministic (seeded), so the same code and the same
// limits always produce the same tests and the same score.

import { GUARDS } from '../config.js';

/** Deterministic PRNG: no Math.random, so a run is reproducible. */
export function makeRandom(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1103515245 + 12345) % 2147483648;
        return s / 2147483648;
    };
}

export function ints(n, lo, hi, seed) {
    const r = makeRandom(seed);
    const out = [];
    for (let i = 0; i < n; i++) out.push(Math.floor(lo + r() * (hi - lo + 1)));
    return out;
}

function clampBig(n) {
    return Math.max(1, Math.min(n, GUARDS.maxStdinBytes > 0 ? 100000 : 100000));
}

/**
 * @param {{kind:string}} shape
 * @param {{maxN:number, maxVal:number, minN:number, fromStatement:boolean}} limits
 * @returns {Array<{id:string,label:string,why:string,stdin:string,mode:'sanitize'|'fast',multiCheck?:boolean}>}
 */
export function buildTests(shape, limits) {
    const maxV = limits.maxVal;
    const minN = limits.minN || 0;
    const small = Math.min(9, maxV);
    const big = clampBig(limits.maxN);
    const allowZero = minN < 1;     // n >= 1 in the statement means "n = 0" is not a bug
    let tests = [];

    switch (shape.kind) {
        case 'n_ints':
            tests = [
                { id: 'max', label: 'قيم قصوى (' + maxV + ') مع n صغير', why: 'مجموع أو ضرب كبير يعدّي حدود int', stdin: '3\n' + [maxV, maxV, maxV].join(' ') + '\n', mode: 'sanitize' },
                { id: 'one', label: 'أصغر حالة: عنصر واحد', why: 'الحالة الأساسية اللي اللوب بتفوتها', stdin: '1\n0\n', mode: 'sanitize' },
                { id: 'neg', label: 'قيم سالبة', why: 'حساب بالسالبة ومقارنات مش متوقعة', stdin: '3\n-5 -5 0\n', mode: 'sanitize' },
                { id: 'dup', label: 'قيم متكررة', why: 'منطق بيفترض إن القيم مختلفة', stdin: '4\n7 7 7 7\n', mode: 'sanitize' },
                allowZero && { id: 'zero', label: 'صفر عناصر (n = 0)', why: 'قراءة قبل التأكد إن فيه عناصر', stdin: '0\n', mode: 'sanitize' },
                { id: 'big', label: 'حجم كبير (n = ' + big + ')', why: 'التعقيد: O(n²) مش هتعدي', stdin: big + '\n' + ints(big, 1, small, 7).join(' ') + '\n', mode: 'fast' }
            ];
            break;

        case 'n_pairs':
            tests = [
                { id: 'max', label: 'أوزان قصوى (' + maxV + ')', why: 'مجموع الأوزان يعدّي int', stdin: '2\n' + maxV + ' ' + maxV + '\n' + maxV + ' ' + maxV + '\n', mode: 'sanitize' },
                { id: 'one', label: 'حافة واحدة', why: 'أقصر حالة ممكنة', stdin: '1\n1 2\n', mode: 'sanitize' },
                { id: 'self', label: 'حافة بتوصل العقدة بنفسها + مكررة', why: 'self loop أو حافة متكررة في graph', stdin: '3\n1 1\n1 2\n1 2\n', mode: 'sanitize' },
                allowZero && { id: 'zero', label: 'صفر حواف (n = 0)', why: 'graph فاضي', stdin: '0\n', mode: 'sanitize' },
                { id: 'big', label: 'حواف كثيرة (n = ' + big + ')', why: 'حجم الـ adjacency والتذكر', stdin: big + '\n' + Array.from({ length: big }, (_, i) => (i % small + 1) + ' ' + ((i + 1) % small + 1)).join('\n') + '\n', mode: 'fast' }
            ];
            break;

        case 't_cases': {
            const bigT = Math.min(big, 60000);
            tests = [
                { id: 'multi', label: 'حالتين متطابقتين (تصفير المتغيرات)', why: 'متغير عام أو array مش بيتصفّر بين الحالات', stdin: '2\n3\n1 2 3\n3\n1 2 3\n', mode: 'sanitize', multiCheck: true },
                { id: 'max', label: 'قيم قصوى (' + maxV + ')', why: 'overflow داخل حالة واحدة', stdin: '1\n3\n' + [maxV, maxV, maxV].join(' ') + '\n', mode: 'sanitize' },
                { id: 'one', label: 'حالة واحدة صغيرة', why: 'الحالة الأساسية', stdin: '1\n1\n0\n', mode: 'sanitize' },
                { id: 'big', label: 'حجم كبير (n = ' + bigT + ')', why: 'تعقيد على أكبر حالة', stdin: '1\n' + bigT + '\n' + ints(bigT, 1, small, 11).join(' ') + '\n', mode: 'fast' }
            ];
            break;
        }

        case 'grid':
            tests = [
                { id: 'one', label: 'شبكة 1×1', why: 'أصغر شبكة ممكنة', stdin: '1 1\n.\n', mode: 'sanitize' },
                { id: 'small', label: 'شبكة 2×2', why: 'بداية/نهاية على الحافة', stdin: '2 2\n..\n..\n', mode: 'sanitize' },
                { id: 'blocked', label: 'شبكة فيها عوائق بدون مسار', why: 'حالة مفيش فيها حل، والحل بيفترض إن فيه', stdin: '3 3\n.#.\n.#.\n.#.\n', mode: 'sanitize' },
                { id: 'edge', label: 'شبكة 3×3 فيها حواف', why: 'حدود الشبكة (i±1, j±1)', stdin: '3 3\n#..\n.#.\n..#\n', mode: 'sanitize' },
                { id: 'big', label: 'شبكة كبيرة (' + Math.min(big, 300) + '×' + Math.min(big, 300) + ')', why: 'BFS/DFS على أكبر شبكة', stdin: Math.min(big, 300) + ' ' + Math.min(big, 300) + '\n' + Array.from({ length: Math.min(big, 300) }, () => '.'.repeat(Math.min(big, 300))).join('\n') + '\n', mode: 'fast' }
            ];
            break;

        case 'n_str': {
            const bigS = Math.min(big, 50000);
            tests = [
                { id: 'one', label: 'حرف واحد', why: 'أصغر نص', stdin: '1\na\n', mode: 'sanitize' },
                { id: 'short', label: 'نص قصير', why: 'الحالة العادية', stdin: '5\nabcde\n', mode: 'sanitize' },
                { id: 'rep', label: 'حروف مكررة', why: 'عدّاد أو set بيفترض حروف مختلفة', stdin: '6\naaaaaa\n', mode: 'sanitize' },
                { id: 'big', label: 'نص طويل (n = ' + bigS + ')', why: 'O(n²) على النص', stdin: bigS + '\n' + 'a'.repeat(bigS) + '\n', mode: 'fast' }
            ];
            break;
        }

        case 'n_strings':
            tests = [
                { id: 'one', label: 'كلمة واحدة', why: 'أصغر عدد كلمات', stdin: '1\nab\n', mode: 'sanitize' },
                { id: 'dup', label: 'كلمات متكررة', why: 'عدّ بالتكرار', stdin: '3\nab\nab\nab\n', mode: 'sanitize' },
                { id: 'big', label: 'كلمات كتير (' + Math.min(big, 20000) + ')', why: 'حجم القراءة والتذكر', stdin: Math.min(big, 20000) + '\n' + Array.from({ length: Math.min(big, 20000) }, (_, i) => 'w' + (i % 97)).join('\n') + '\n', mode: 'fast' }
            ];
            break;

        case 'n_queries': {
            const q = Math.min(big, 20000);
            tests = [
                { id: 'one', label: 'استعلام واحد', why: 'أصغر عدد استعلامات', stdin: '1\n1\n', mode: 'sanitize' },
                allowZero && { id: 'zero', label: 'صفر استعلامات', why: 'قراءة قبل التأكد إن فيه استعلامات', stdin: '0\n', mode: 'sanitize' },
                { id: 'neg', label: 'استعلام بقيمة سالبة', why: 'حدود سالبة في الاستعلام', stdin: '2\n-1\n0\n', mode: 'sanitize' },
                { id: 'big', label: 'استعلامات كتير (q = ' + q + ')', why: 'تكلفة كل استعلام', stdin: q + '\n' + ints(q, 1, small, 13).join('\n') + '\n', mode: 'fast' }
            ];
            break;
        }

        case 'array_queries': {
            const n = Math.min(big, 5000);
            const q = Math.min(big, 5000);
            tests = [
                { id: 'one', label: 'عنصر واحد واستعلام واحد', why: 'أصغر حالة', stdin: '1 1\n5\n1 1\n', mode: 'sanitize' },
                { id: 'edge', label: 'استعلامات على أطراف المصفوفة', why: 'off-by-one في l و r', stdin: '3 2\n1 2 3\n1 3\n3 3\n', mode: 'sanitize' },
                { id: 'neg', label: 'قيم سالبة', why: 'sum/max على قيم سالبة', stdin: '3 1\n-1 -2 -3\n1 3\n', mode: 'sanitize' },
                { id: 'big', label: 'مصفوفة كبيرة (n = q = ' + n + ')', why: 'تعقيد الاستعلام: O(n) لكل استعلام مش هتعدي', stdin: n + ' ' + q + '\n' + ints(n, 1, small, 17).join(' ') + '\n' + Array.from({ length: q }, () => '1 ' + n).join('\n') + '\n', mode: 'fast' }
            ];
            break;
        }

        case 'single_int':
            tests = [
                { id: 'zero', label: 'الصفر', why: 'قسمة على n أو لوب فاضي', stdin: '0\n', mode: 'sanitize' },
                { id: 'one', label: 'واحد', why: 'أصغر حالة موجبة', stdin: '1\n', mode: 'sanitize' },
                { id: 'neg', label: 'قيمة سالبة', why: 'منطق بيفترض إن n موجب', stdin: '-1\n', mode: 'sanitize' },
                { id: 'max', label: 'القيمة القصوى (' + maxV + ')', why: 'overflow أو بطء عند الحد', stdin: maxV + '\n', mode: 'sanitize' },
                { id: 'big', label: 'حجم كبير (' + big + ')', why: 'تعقيد الحل', stdin: big + '\n', mode: 'fast' }
            ];
            break;

        case 'two_ints':
            tests = [
                { id: 'one', label: '1 و 1', why: 'أصغر حالة', stdin: '1 1\n', mode: 'sanitize' },
                { id: 'zero', label: 'صفر في الطرفين', why: 'قسمة على صفر', stdin: '0 0\n', mode: 'sanitize' },
                { id: 'neg', label: 'قيم سالبة', why: 'منطق بيفترض موجب', stdin: '-1 -1\n', mode: 'sanitize' },
                { id: 'max', label: 'القيم القصوى', why: 'overflow في الجمع أو الضرب', stdin: maxV + ' ' + maxV + '\n', mode: 'sanitize' }
            ];
            break;

        case 'single_string':
            tests = [
                { id: 'one', label: 'حرف واحد', why: 'أصغر نص', stdin: 'a\n', mode: 'sanitize' },
                { id: 'pal', label: 'نص palindrome', why: 'منطق بيتعامل مع النص كـ array', stdin: 'abba\n', mode: 'sanitize' },
                { id: 'rep', label: 'حرف واحد مكرر', why: 'عدّاد حروف', stdin: 'aaaaaa\n', mode: 'sanitize' },
                { id: 'big', label: 'نص طويل (' + Math.min(big, 50000) + ')', why: 'O(n²) على النص', stdin: 'a'.repeat(Math.min(big, 50000)) + '\n', mode: 'fast' }
            ];
            break;

        default:
            return [];
    }

    return tests.filter(Boolean).slice(0, GUARDS.maxTestsPerRun);
}
