// Static panels: what the tool knows, and the security model.
//
// The security panel is generated from config so the numbers shown are the
// numbers enforced: a guard that is not in config does not appear here.

import { el } from './dom.js';
import { GUARDS, CSP, ENDPOINT } from '../config.js';

export function securityPanel() {
    const host = ENDPOINT.replace(/^https:\/\//, '').split('/')[0];
    return el('section', { class: 'wa-limits wa-sec' }, [
        el('h2', { text: 'الأمان — اللي مطبّق فعلًا في الكود' }),
        el('ul', {}, [
            el('li', {}, [el('strong', { text: 'مفيش سيرفر ولا قاعدة بيانات: ' }), el('span', { text: 'الصفحة ملفات static على GitHub Pages. مفيش API بتاعتنا، مفيش حسابات، مفيش cookies، مفيش localStorage، ومفيش telemetry. الكود بيعيش في الصفحة وبس.' })]),
            el('li', {}, [el('strong', { text: 'الكود بيسيب المتصفح في مكان واحد: ' }), el('span', { text: host + '. الصفحة مش بتكلّم أي دومين تاني، وده مفروض بالـ Content-Security-Policy: connect-src https://godbolt.org وباقي القواعد default-src self. النص الكامل في index.html.' })]),
            el('li', {}, [el('strong', { text: 'مفيش تنفيذ لكودك جوه الصفحة: ' }), el('span', { text: 'مفيش eval ولا WASM interpreter هنا. التنفيذ كله على محرك Compiler Explorer المعزول، والنتيجة بترجع كنص بيتعرض، مش بيتنفّذ.' })]),
            el('li', {}, [el('strong', { text: 'حدود مطبّقة قبل أي طلب: ' }), el('span', { text: 'أقصى حجم كود ' + Math.round(GUARDS.maxCodeBytes / 1024) + 'KB، أقصى ' + GUARDS.maxTestsPerRun + ' تيستات في التشغيلة، ' + GUARDS.concurrency + ' تشغيلات متوازية بالكتير، ' + Math.round(GUARDS.cooldownMs / 1000) + ' ثانية إجباري بين كل تشغيلتين، و' + Math.round(GUARDS.requestTimeoutMs / 1000) + ' ثانية timeout لكل طلب.' })]),
            el('li', {}, [el('strong', { text: 'مفيش موديل في التشغيل: ' }), el('span', { text: 'الأداة مش بتسأل LLM ولا بتولّد كلام عن الكود. كل ملاحظة معاها رسالة من التشغيل نفسه أو input بيعيد إنتاج الفشل، فالـ prompt injection مالوش سطح هنا أصلًا.' })]),
            el('li', {}, [el('strong', { text: 'الصدق في الحدود: ' }), el('span', { text: host + ' سيرفر عام بتاع طرف تالت، ومش بنتحكم في سياسة الاحتفاظ عنده، وممكن يبطأ أو يرفض. متلزقش أسرار ولا كود شغل خاص. الأداة بتقولك ده قبل ما تشغّل، مش بعد ما يحصل.' })])
        ])
    ]);
}

export function limitsPanel() {
    return el('section', { class: 'wa-limits' }, [
        el('h2', { text: 'إيه اللي الأداة بتعرفه وإيه اللي لأ' }),
        el('ul', {}, [
            el('li', {}, [el('strong', { text: 'بتعرف: ' }), el('span', { text: 'تقرأ شكل الـ input من طريقة قراءتك للبيانات (cin >> n ولوب على n، while(t--)، list(map(int, ...)) ...)، والحدود من نص المسألة لو لزقتها، وتشغّل الكود فعليًا وترصد الوقوع و undefined behavior والبطء، وتقارن بحل مرجعي لو لزقته.' })]),
            el('li', {}, [el('strong', { text: 'Python: ' }), el('span', { text: 'بيتشغّل تحت trace hook، فبيقولك آخر السطور اللي اتنفذت، والسطر اللي وقع، والقيم اللي كانت موجودة وقتها.' })]),
            el('li', {}, [el('strong', { text: 'C++: ' }), el('span', { text: 'بيتكومبايل بـ debug info و address/undefined-behaviour sanitizers، فالسطر والسبب بيجوا من التشغيل نفسه. مفيش ترايس سطر بسطر في C++، وده مكتوب هنا بدل ما ندّعي إنه موجود.' })]),
            el('li', {}, [el('strong', { text: 'مش بتعرف: ' }), el('span', { text: 'لو الحل بيطلع إجابة غلط من غير ما يقع (WA منطقي)، محتاجة حل مرجعي تقارن بيه. ولو شكل الـ input مش واضح من الكود، هطلب منك sample. والدرجة بتقيس المتانة على التيستات دي، مش صحة الحل.' })])
        ])
    ]);
}

export function footer() {
    return el('div', { class: 'wa-foot' }, [
        el('p', { text: 'الأداة دي بتشتغل على القاعدة الوحيدة اللي بتفرق: الحكم جاي من التشغيل، مش من تخمين. أي ملاحظة في الصفحة دي معاها التيست اللي أنتجها، ومفيش ملاحظة من غير دليل.' }),
        el('p', { class: 'wa-warn-line', text: 'لو بتجرّب: استخدم كود سامبل بس. متلزقش أسرار ولا باسوردات ولا مفاتيح ولا كود كورس أو شغل خاص — التشغيل بيتبعت لمحرك عام.' })
    ]);
}
