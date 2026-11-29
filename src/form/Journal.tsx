import {
  AllCommunityModule,
  ClientSideRowModelModule,
  ModuleRegistry,
  PinnedRowModule,
} from 'ag-grid-community'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-quartz.css'

import { JournalMainForm} from './JournalMainForm'
import { JournalFormHead } from './JournalFormHead'

import {initAcc} from './Menu'
import {journalColumnsDefs} from '../ColumnsDefs.ts'
import {IJournal, IJournal2} from '../Models.ts'
import {defaultColDefX, JournalGrid} from '../IWSGrid.tsx'
import Login from './Login.tsx'
import {formatumber2Digits} from '../utils/Utils.ts'
import {useDispatch} from 'react-redux'
import {logout} from '../utils/FormUtils.tsx'
import {generateDocx} from '../utils/XlsUtils.ts'
import useJForm from './useJForm.ts'
import useForm from './useForm.ts'
import {TEMPLATE_ENUM} from "../Props.ts";
import {useEffect} from "react";

ModuleRegistry.registerModules([
  AllCommunityModule,
  ClientSideRowModelModule,
  PinnedRowModule,
])

const Journal = () => {
  const [{  t, title, language, profile, handleLanguageChange, company,  module_}] = useForm()
  const {currency, locale} = profile
  const  [{ accData, rowData, setRowData, current, setCurrent, fmodule, submitQuery, submitQuery2, onRowSelected, styles}] = useJForm<IJournal>()
  if (module_ === '11111' || module_ === 11111) return <Login/>
  const dispatch = useDispatch()
  const height = 20

  useEffect(() => {
    submitQuery(null, current)
    setCurrent(current)
  }, [])

  const formatter = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const format = (d: IJournal):IJournal2 => {
    const  totalx_debit= d.idebit + d.debit
    const  totalx_credit= d.icredit + d.credit
    const balance = (totalx_debit> totalx_credit?totalx_debit-totalx_credit:totalx_credit-totalx_debit).toFixed(2)
    return {
      ...d
      , ...initJournal
      , id:d?.id, transid:d?.transid, oid:d?.oid, account:d?.account, oaccount:d?.oaccount, transdate:d?.transdate?.toString()
      , side:d?.side, text:d?.text, period:`${d?.period}`, month:`${d?.month}`, year:`${d?.year}`
      , amount: d?.amount?.toFixed(2)
      , idebit: d?.idebit?.toFixed(2)
      , icredit: d?.icredit?.toFixed(2)
      , debit: d?.debit?.toFixed(2)
      , credit: d?.credit?.toFixed(2)
      , bdebit: totalx_debit> totalx_credit?balance:''
      , bcredit: totalx_credit>totalx_debit?balance:''
      , modelid: d?.modelid
        //, balance: balance
    }
  }
  const initJournal:IJournal2 = {
    id: BigInt(-1),
    transid: BigInt(-1),
    oid: '',
    account: '',
    oaccount: '',
    transdate: '',
    postingdate: '',
    enterdate: '',
    period: '',
    amount: '',
    idebit: '',
    debit: '',
    icredit: '',
    credit: '',
    bdebit : '',
    bcredit : '',
    currency: '',
    side: true,
    text: '',
    month: '',
    year: '',
    company: '',
    file_content: '',
    modelid: -1,
  }
    const sumData = (data: IJournal[]) => {
    const idebit = data.reduce((acc, currentData: IJournal) => acc + currentData.idebit, 0.0)
    const icredit = data.reduce((acc, currentData: IJournal) => acc + currentData.icredit, 0.0)
    const debit = data.reduce((acc, currentData: IJournal) => acc + currentData.debit, 0.0)
    const credit = data.reduce((acc, currentData: IJournal) => acc + currentData.credit, 0.0)
    const  total_debit= idebit + debit
    const  total_credit= icredit + credit
    const balance = (total_debit> total_credit?total_debit-total_credit:total_credit-total_debit).toFixed(2)
    const bdebit = total_debit > total_credit?balance:''
    const bcredit = total_credit >total_debit?balance:''
    const accountx = data.reduce((_, currentData: IJournal) => currentData?.account, '')
    const currencyx = data.reduce((_, currentData: IJournal) => currentData?.currency, '')
    const modelidx = data.reduce((_, currentData: IJournal) => currentData?.modelid, -1)
    const companyx = data.reduce((_, currentData: IJournal) => currentData?.company, '')
    return {idebit, icredit, debit, credit, bdebit, bcredit, accountx, currencyx, modelidx, companyx};
  }
  const {currencyx, modelidx, companyx} = sumData(rowData)
  const totalPac0:IJournal = {
    id: BigInt(-1)
    , transid: BigInt(-1)
    , oid: ''
    , account: ''
    , oaccount: ''
    , transdate: new Date()
    , postingdate:  new Date()
    , enterdate:  new Date()
    , side:true, text:'', month:0, year:0, file_content:''
    , amount: Number(0.0.toFixed(2))
    ,  idebit: Number(0.0.toFixed(2))
    , icredit: Number(0.0.toFixed(2))
    , debit: Number(0.0.toFixed(2))
    , credit: Number(0.0.toFixed(2))
    , bdebit: Number(0.0.toFixed(2))
    , bcredit: Number(0.0.toFixed(2))
    , modelid: modelidx, period:0, currency: currencyx, company: companyx
  }

  const totalPac = (rowData: IJournal[]):IJournal => {
    const idebit = rowData.reduce((acc, currentData: IJournal) => acc + currentData.idebit, 0.0)
    const icredit = rowData.reduce((acc, currentData: IJournal) => acc + currentData.icredit, 0.0)
    const debit = rowData.reduce((acc, currentData: IJournal) => acc + currentData.debit, 0.0)
    const credit = rowData.reduce((acc, currentData: IJournal) => acc + currentData.credit, 0.0)
    const currencyx = rowData.reduce((_, currentData: IJournal) => currentData?.currency, '')

    return { ...rowData[0]
      , id: BigInt(0),  transid:BigInt(0), oid:'', account: 'Total', oaccount: ''
      , idebit: Number(idebit.toFixed(2))
      , icredit: Number(icredit.toFixed(2))
      , debit: Number(debit.toFixed(2))
      , credit: Number(credit.toFixed(2))
      , bdebit: Number((idebit + debit).toFixed(2))
      , bcredit: Number((icredit + credit).toFixed(2))
      , modelid: modelidx, period: 0, currency: currencyx, company: companyx
    }
  }
  const toBalance2 = (m:IJournal) => {
    const currentAcc= accData.find(acc=>acc.id === m.account)??initAcc
    const x= m?.bdebit??0.0
    const y= m?.bcredit??0.0
    const balance = currentAcc.isDebit ? x-y :y-x

    return {...m, id:m.id, modelid:m.modelid, currency:m.currency, account:m.account
      , transdate: formatter.format(new Date(m.transdate)), text: m.text.substring(0, 50)
      , amount:m.amount==0.0?'':formatumber2Digits (m.amount,'de-DE', 2)
      , idebit: m.idebit==0.0?'':formatumber2Digits (m.idebit,'de-DE', 2)
      , icredit:m.icredit==0.0?'':formatumber2Digits (m.icredit,'de-DE', 2)
      , debit:m.debit==0.0?'':formatumber2Digits (m.debit,'de-DE', 2)
      , credit:m.credit==0.0?'':formatumber2Digits (m.credit,'de-DE', 2)
      , bdebit:m.bdebit==0.0?'':formatumber2Digits (m.idebit+m.debit,'de-DE', 2)
      , bcredit:m.bcredit==0.0?'':formatumber2Digits (m.icredit+m.credit,'de-DE', 2)
      , balance: formatumber2Digits(balance, 'de-DE', 2)
      , period:m.period, name:'', company:m.company
    }
  }

  const getData =() => {
    const total_bdebit = rowData.filter(rd=>rd.side).reduce((accumulator:number, currentData:IJournal):number => accumulator + currentData.amount, 0.0)
    const total_bcredit:number = rowData.filter(rd=>!rd.side).reduce((accumulator:number, currentData:IJournal):number => accumulator + currentData.amount , 0.0)
    return {
      fromPeriod:current.fromPeriod
      , toPeriod:current.toPeriod
      , currency:rowData?rowData[0].currency:''
      , total_bdebit:total_bdebit==0.0?'':formatumber2Digits (total_bdebit,'de-DE', 2)
      , total_bcredit:total_bcredit==0.0?'':formatumber2Digits (total_bcredit,'de-DE', 2)
      , data: rowData.map(toBalance2)}
  }

  // const onSelectionChanged = (event: SelectionChangedEvent) => {
  //   const selectedData = event.api.getSelectedRows();
  //   setSelectedRows(selectedData);
  //   console.log('Selected rows updated:', selectedData);
  // };
  const buildTotal = (data:IJournal[]):void =>{
    let d = [...data]
    if (current.toPeriod == undefined || current.toPeriod == -1) {
      d.splice(0, d.length)
      d.push(totalPac0)
    } else {
      const index = d.findIndex(d => d.period === 0)
      const total = totalPac(data)
      if (index === -1) {
        d.push(total)
        setRowData(d)
      }
    }
  }

  buildTotal(rowData)
  return (
    <div style={{...styles.inner}} >
      <JournalFormHead style={{...styles.inner2}} title={title} submitQuery={submitQuery} dispatch={dispatch}
                       logout ={logout} submitQuery2={submitQuery2} balancesheet={false} t={t}
                       template1EnumId={TEMPLATE_ENUM.FIRST} fmodule ={fmodule}
                       current={ { ...current, id: `${current.fromPeriod}${current.toPeriod}`, modelid:current.modelid, company:company}}
                       getData={getData} submitPrintPreview = {generateDocx}  language={language} handleLanguageChange={handleLanguageChange}
      />
      <JournalMainForm current={current} setCurrent={setCurrent} t={t} accData={accData} height={height}
        // @ts-expect-error -- legacy, see TODO
                       stylesx={{height: 950, paddingBottom: 5}} ids={['3310', "1100"]}/>
      <div style={{paddingLeft: 1, paddingRight: 1, paddingTop: 20, height: 600, width: '100%'}}>
      {/*<div style={{paddingLeft: 1, paddingRight: 1, paddingTop: 5, height: 560, width: '100%'}}>*/}
        <JournalGrid columnDefs ={journalColumnsDefs(t, locale??'fr-FR', currency??'EUR')} defaultColDef ={{...defaultColDefX, filter:true}}
                     onRowSelected={onRowSelected} rowData={ rowData.map(format)}/>
      </div>
    </div>
  )
}
export default Journal
