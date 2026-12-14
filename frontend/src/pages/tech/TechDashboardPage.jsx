import {useEffect,useState} from 'react';
import { TableSkeleton } from '../../components/Skeleton';
import {Link} from 'react-router-dom';
import {ArrowUpRight,CalendarDays} from 'lucide-react';
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,AreaChart,Area,Legend} from 'recharts';
import {repairApi,statisticsApi} from '../../api/endpoints';
import {extractErrorMessage} from '../../api/axiosClient';
import {formatVND} from '../../utils/format';
import {ErrorState} from '../../components/Feedback';
import PageHeading from '../../components/PageHeading';
import RequestList from '../../components/RequestList';
const reportYears = Array.from({length: 101}, (_, index) => 2100 - index);

export default function TechDashboardPage() {
  const currentYear = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(new Date()));
  const [year, setYear] = useState(currentYear);
  const [overview, setOverview] = useState(null);
  const [pendingList, setPendingList] = useState(null);
  const [pendingError, setPendingError] = useState('');
  const [pendingAttempt, setPendingAttempt] = useState(0);
  const [overviewError, setOverviewError] = useState('');
  const [overviewAttempt, setOverviewAttempt] = useState(0);
  const [report, setReport] = useState(null);
  const [reportAttempt, setReportAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    statisticsApi.getOverview()
      .then(({ data }) => { if (active) setOverview(data); })
      .catch(err => { if (active) setOverviewError(extractErrorMessage(err)); });
    return () => { active = false; };
  }, [overviewAttempt]);

  useEffect(() => {
    let active = true;
    repairApi.searchAll({ status: 'PENDING', page: 0, size: 5 })
      .then(({ data }) => { if (active) setPendingList(data.content || []); })
      .catch(err => { if (active) setPendingError(extractErrorMessage(err)); });
    return () => { active = false; };
  }, [pendingAttempt]);

  useEffect(() => {
    let active = true;
    statisticsApi.getMonthly(year).then(({data}) => {
      if (active) setReport({ year, rows: data.map(m => ({ ...m, acceptedRevenue: Number(m.acceptedRevenue || 0) })) });
    }).catch(err => {
      if (active) setReport({ year, error: extractErrorMessage(err) });
    });
    return () => { active = false; };
  }, [year, reportAttempt]);

  const monthly = report?.year === year ? report.rows : null;
  const kpis=[
   {label:'Tổng yêu cầu',value:overview?.totalRequests??0,sub:`${overview?.pendingRequests??0} chờ tiếp nhận · ${overview?.inProgressRequests??0} đang sửa`},
   {label:'Phiếu hoàn thành',value:overview?.completedRequests??0,sub:'Đã sửa xong và đã bàn giao'},
   {label:'Xử lý trung bình',value:overview?.avgProcessingHours==null?'—':`${overview.avgProcessingHours} giờ`,sub:'Từ khi gửi đến khi sửa xong'},
   {label:'Chi phí được chấp nhận',value:formatVND(overview?.totalAcceptedCost??0),sub:'Chỉ báo giá khách đã đồng ý',money:true},
  ];
  const tick={fontSize:11,fill:'var(--chart-muted)'};
  const tooltip={borderRadius:8,border:'1px solid var(--chart-grid)',fontSize:12};
  return <div className="space-y-7 content-reveal">
   <PageHeading title="Tổng quan dịch vụ" description="Theo dõi hoạt động tiếp nhận, sửa chữa và báo giá đã được chấp thuận."/>
   <section aria-label="Chỉ số toàn hệ thống" aria-busy={!overview && !overviewError} data-loading={(!overview && !overviewError) || undefined}>
    {overviewError ? <ErrorState message={overviewError} onRetry={() => {
      setOverviewError('');
      setOverviewAttempt(value => value + 1);
    }} /> : !overview ? <div className="metric-strip" role="status"><span className="sr-only">Đang tải chỉ số toàn hệ thống…</span>{kpis.map(k=><div key={k.label} className="metric-item"><p>{k.label}</p><strong className={k.money?'metric-money':''}>—</strong><span>{k.sub}</span></div>)}</div>
      : <div className="metric-strip">{kpis.map(k=><div key={k.label} className="metric-item"><p>{k.label}</p><strong className={k.money?'metric-money':''}>{k.value}</strong><span>{k.sub}</span></div>)}</div>}
   </section>
   <section className="card chart-section"><header className="section-header"><div><h2 className="section-title">Hoạt động theo tháng</h2><p className="section-caption">Thống kê theo năm gửi yêu cầu. Các chỉ số phía trên tính trên toàn bộ dữ liệu.</p></div><div className="year-filter"><CalendarDays size={17}/><label htmlFor="stats-year" className="sr-only">Năm thống kê</label><select id="stats-year" value={year} onChange={e=>setYear(Number(e.target.value))} className="input-field font-mono">{reportYears.map(y=><option key={y}>{y}</option>)}</select></div></header>
    {report?.year === year && report.error ? <ErrorState message={report.error} onRetry={() => {
      setReport(null);
      setReportAttempt(value => value + 1);
    }} /> : !monthly ? <p className="p-8 text-stone-500" role="status">Đang tải thống kê năm {year}…</p> : <>
    <div className="chart-grid"><div className="chart-panel"><h3>Yêu cầu & hoàn thành</h3><div className="chart-area" role="img" aria-label={`Biểu đồ số yêu cầu và số phiếu hoàn thành từng tháng năm ${year}`}>
     <ResponsiveContainer width="100%" height="100%"><BarChart data={monthly} margin={{top:14,right:8,left:-24,bottom:0}}><CartesianGrid stroke="var(--chart-grid)" vertical={false}/><XAxis dataKey="month" tick={tick} tickLine={false} axisLine={false} tickFormatter={m=>`T${m}`}/><YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false}/><Tooltip labelFormatter={m=>`Tháng ${m}`} contentStyle={tooltip} cursor={{fill:'var(--chart-canvas)'}}/><Legend wrapperStyle={{fontSize:12,paddingTop:12}}/><Bar dataKey="totalRequests" name="Tổng yêu cầu" fill="var(--chart-accent)" radius={[3,3,0,0]} maxBarSize={18} isAnimationActive={false}/><Bar dataKey="completedRequests" name="Đã hoàn thành" fill="var(--chart-ink)" radius={[3,3,0,0]} maxBarSize={18} isAnimationActive={false}/></BarChart></ResponsiveContainer>
    </div></div><div className="chart-panel"><h3>Chi phí được chấp nhận</h3><div className="chart-area" role="img" aria-label={`Biểu đồ chi phí được chấp nhận từng tháng năm ${year}`}>
     <ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly} margin={{top:14,right:8,left:-10,bottom:0}}><CartesianGrid stroke="var(--chart-grid)" vertical={false}/><XAxis dataKey="month" tick={tick} tickLine={false} axisLine={false} tickFormatter={m=>`T${m}`}/><YAxis tick={tick} tickFormatter={v=>v>=1000000?`${v/1000000}tr`:v>=1000?`${v/1000}k`:v} axisLine={false} tickLine={false}/><Tooltip labelFormatter={m=>`Tháng ${m}`} formatter={v=>[formatVND(v),'Chi phí được chấp nhận']} contentStyle={tooltip}/><Area type="linear" dataKey="acceptedRevenue" stroke="var(--chart-accent)" fill="var(--chart-accent)" fillOpacity={.08} strokeWidth={2} isAnimationActive={false}/></AreaChart></ResponsiveContainer>
    </div><p className="chart-unit">Đơn vị: VNĐ</p></div></div>
    <details className="chart-data"><summary>Xem dữ liệu biểu đồ dạng bảng</summary><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Tháng</th><th>Yêu cầu</th><th>Hoàn thành</th><th>Chi phí được chấp nhận</th></tr></thead><tbody>{monthly.map(m=><tr key={m.month}><td className="code-text">{m.month}/{year}</td><td>{m.totalRequests}</td><td>{m.completedRequests}</td><td className="code-text">{formatVND(m.acceptedRevenue)}</td></tr>)}</tbody></table></div></details></>}
   </section>
   <section className="card overflow-hidden"><header className="section-header"><div><h2 className="section-title">Cần tiếp nhận</h2><p className="section-caption">Kiểm tra thiết bị và gửi báo giá cho khách hàng.</p></div><Link to="/tech/requests" className="text-link inline-flex items-center gap-2">Tất cả phiếu <ArrowUpRight size={16}/></Link></header>
    {pendingError ? <ErrorState message={pendingError} onRetry={() => {
      setPendingError('');
      setPendingAttempt(value => value + 1);
    }} /> : !pendingList ? <TableSkeleton rows={3} columns={6} label="Đang tải phiếu chờ tiếp nhận…"/>
      : pendingList.length ? <RequestList requests={pendingList} technician/>
        : <p className="p-8 text-stone-500">Không có yêu cầu đang chờ tiếp nhận.</p>}
   </section>
  </div>;
}
