'use client'

import React from 'react'
import ToolLayout from '../../components/ToolLayout'

export default function InstagramTermsPage() {
  return (
   
      <ToolLayout 
        title="利用規約" 
        subtitle="本ツールの利用に関する規約です"
      >
     

      <main className="terms-page max-w-4xl mx-auto">
        <div className="bg-white dark:bg-slate-800 rounded-lg p-8 shadow-sm border border-slate-200 dark:border-slate-700">
          
          {/* 利用規約の内容 */}
          <div className="space-y-6 text-sm text-slate-700 dark:text-slate-300">
            
            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第1条（適用）</h2>
              <p className="leading-relaxed">
                本規約は、Signal. Instagramツール（以下「本サービス」）の利用に関する条件を定めるものです。
                ユーザーは本規約に従って本サービスを利用するものとします。
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第2条（利用登録）</h2>
              <p className="leading-relaxed">
                本サービスの利用を希望する者は、本規約に同意の上、当社の定める方法によって利用登録を申請するものとします。
                当社は、利用登録の申請者に以下の事由があると判断した場合、利用登録の申請を承認しないことがあります。
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1 ml-4">
                <li>虚偽の事項を届け出た場合</li>
                <li>本規約に違反したことがある者からの申請である場合</li>
                <li>その他、当社が利用登録を適当でないと判断した場合</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第3条（禁止事項）</h2>
              <p className="leading-relaxed mb-2">
                ユーザーは、本サービスの利用にあたり、以下の行為をしてはなりません。
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>法令または公序良俗に違反する行為</li>
                <li>犯罪行為に関連する行為</li>
                <li>当社のサーバーまたはネットワークの機能を破壊したり、妨害したりする行為</li>
                <li>本サービスの運営を妨害するおそれのある行為</li>
                <li>他のユーザーに関する個人情報等を収集または蓄積する行為</li>
                <li>他のユーザーに成りすます行為</li>
                <li>当社のサービスに関連して、反社会的勢力に対して直接または間接に利益を供与する行為</li>
                <li>その他、当社が不適切と判断する行為</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第4条（本サービスの提供の停止等）</h2>
              <p className="leading-relaxed">
                当社は、以下のいずれかの事由があると判断した場合、ユーザーに事前に通知することなく本サービスの全部または一部の提供を停止または中断することができるものとします。
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1 ml-4">
                <li>本サービスにかかるコンピュータシステムの保守点検または更新を行う場合</li>
                <li>地震、落雷、火災、停電または天災などの不可抗力により、本サービスの提供が困難となった場合</li>
                <li>その他、当社が本サービスの提供が困難と判断した場合</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第5条（利用制限および登録抹消）</h2>
              <p className="leading-relaxed">
                当社は、ユーザーが以下のいずれかに該当する場合には、事前の通知なく、ユーザーに対して、本サービスの全部もしくは一部の利用を制限し、またはユーザーとしての登録を抹消することができるものとします。
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1 ml-4">
                <li>本規約のいずれかの条項に違反した場合</li>
                <li>登録事項に虚偽の事実があることが判明した場合</li>
                <li>その他、当社が本サービスの利用を適当でないと判断した場合</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第6条（免責事項）</h2>
              <p className="leading-relaxed">
                当社は、本サービスに関して、ユーザーと他のユーザーまたは第三者との間において生じた取引、連絡または紛争等について一切責任を負いません。
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第7条（サービス内容の変更等）</h2>
              <p className="leading-relaxed">
                当社は、ユーザーに通知することなく、本サービスの内容を変更しまたは本サービスの提供を中止することができるものとし、これによってユーザーまたは第三者に生じた損害について一切の責任を負いません。
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第8条（利用規約の変更）</h2>
              <p className="leading-relaxed">
                当社は、必要と判断した場合には、ユーザーに通知することなくいつでも本規約を変更することができるものとします。
                なお、本規約の変更後、本サービスの利用を継続した場合には、変更後の規約に同意したものとみなします。
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第9条（通知または連絡）</h2>
              <p className="leading-relaxed">
                ユーザーと当社との間の通知または連絡は、当社の定める方法によって行うものとします。
                当社は、ユーザーから、当社が定める方法に従った通知がない限り、ユーザーが変更したものとみなすことができます。
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第10条（権利義務の譲渡の禁止）</h2>
              <p className="leading-relaxed">
                ユーザーは、当社の書面による事前の承諾なく、利用契約上の地位または本規約に基づく権利もしくは義務を第三者に譲渡し、または担保に供することはできません。
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">第11条（準拠法・裁判管轄）</h2>
              <ol className="list-decimal list-inside space-y-1 ml-4">
                <li>本規約の解釈にあたっては、日本法を準拠法とします。</li>
                <li>本サービスに関して紛争が生じた場合には、東京地方裁判所を第一審の専属的合意管轄裁判所とします。</li>
              </ol>
            </section>

            <div className="text-center pt-6 border-t border-slate-200 dark:border-slate-600">
              <p className="text-slate-500 dark:text-slate-400">
                以上
              </p>
              <p className="text-slate-500 dark:text-slate-400 mt-2">
                2025年1月1日 制定
              </p>
            </div>
          </div>
        </div>
      </main>
    </ToolLayout>
  )
}
