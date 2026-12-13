import {useEffect,useState} from 'react';
import { TableSkeleton } from '../../components/Skeleton';
import {Link} from 'react-router-dom';
import {ArrowUpRight,CalendarDays} from 'lucide-react';
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,AreaChart,Area,Legend} from 'recharts';
import {repairApi,statisticsApi} from '../../api/endpoints';
import {useToast} from '../../context/ToastContext';
import {extractErrorMessage} from '../../api/axiosClient';
import {formatVND} from '../../utils/format';
import {ErrorState} from '../../components/Feedback';
import useReducedMotion from '../../hooks/useReducedMotion';
import PageHeading from '../../components/PageHeading';
import PageLoading from '../../components/PageLoading';
import RequestList from '../../components/RequestList';
export default function TechDashboardPage() {
  const reducedMotion = useReducedMotion();
  const toast = useToast();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [overview, setOverview] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [pendingList, setPendingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = async (selectedYear) => {
    setLoading(true); setError('');
    try {
      const [ovRes, moRes, reqRes] = await Promise.all([
        statisticsApi.getOverview(),
        statisticsApi.getMonthly(selectedYear),
        repairApi.searchAll({ status: 'PENDING', page: 0, size: 5 }),
      ]);
      setOverview(ovRes.data);
      setMonthly(
        moRes.data.map((m) => ({
          ...m,
          label: `Tháng ${m.month}`,
          acceptedRevenue: Number(m.acceptedRevenue || 0),
        }))
      );
      setPendingList(reqRes.data.content || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải dữ liệu thống kê.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats(year);
  }, [year]);

  if (loading && !overview) return <PageLoading label="Đang tải thống kê…" />;

  if (error) return <ErrorState message={error} onRetry={() => loadStats(year)} />;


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
   <section className="metric-strip" aria-label="Chỉ số toàn hệ thống" aria-busy={loading} data-loading={loading||undefined}>{kpis.map(k=><div key={k.label} className="metric-item"><p>{k.label}</p><strong className={k.money?'metric-money':''}>{k.value}</strong><span>{k.sub}</span></div>)}</section>
   <section className="card chart-section"><header className="section-header"><div><h2 className="section-title">Hoạt động theo tháng</h2><p className="section-caption">Thống kê theo năm gửi yêu cầu. Các chỉ số phía trên tính trên toàn bộ dữ liệu.</p></div><div className="year-filter"><CalendarDays size={17}/><label htmlFor="stats-year" className="sr-only">Năm thống kê</label><select id="stats-year" value={year} onChange={e=>setYear(Number(e.target.value))} className="input-field font-mono">{[currentYear-1,currentYear,currentYear+1].map(y=><option key={y}>{y}</option>)}</select></div></header>
    <div className="chart-grid"><div className="chart-panel"><h3>Yêu cầu & hoàn thành</h3><div className="chart-area" role="img" aria-label={`Biểu đồ số yêu cầu và số phiếu hoàn thành từng tháng năm ${year}`}>
     <ResponsiveContainer width="100%" height="100%"><BarChart data={monthly} margin={{top:14,right:8,left:-24,bottom:0}}><CartesianGrid stroke="var(--chart-grid)" vertical={false}/><XAxis dataKey="month" tick={tick} tickLine={false} axisLine={false} tickFormatter={m=>`T${m}`}/><YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false}/><Tooltip labelFormatter={m=>`Tháng ${m}`} contentStyle={tooltip} cursor={{fill:'var(--chart-canvas)'}}/><Legend wrapperStyle={{fontSize:12,paddingTop:12}}/><Bar dataKey="totalRequests" name="Tổng yêu cầu" fill="var(--chart-accent)" radius={[3,3,0,0]} maxBarSize={18} isAnimationActive={false}/><Bar dataKey="completedRequests" name="Đã hoàn thành" fill="var(--chart-ink)" radius={[3,3,0,0]} maxBarSize={18} isAnimationActive={false}/></BarChart></ResponsiveContainer>
    </div></div><div className="chart-panel"><h3>Chi phí được chấp nhận</h3><div className="chart-area" role="img" aria-label={`Biểu đồ chi phí được chấp nhận từng tháng năm ${year}`}>
     <ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly} margin={{top:14,right:8,left:-10,bottom:0}}><CartesianGrid stroke="var(--chart-grid)" vertical={false}/><XAxis dataKey="month" tick={tick} tickLine={false} axisLine={false} tickFormatter={m=>`T${m}`}/><YAxis tick={tick} tickFormatter={v=>v>=1000000?`${v/1000000}tr`:v>=1000?`${v/1000}k`:v} axisLine={false} tickLine={false}/><Tooltip labelFormatter={m=>`Tháng ${m}`} formatter={v=>[formatVND(v),'Chi phí được chấp nhận']} contentStyle={tooltip}/><Area type="linear" dataKey="acceptedRevenue" stroke="var(--chart-accent)" fill="var(--chart-accent)" fillOpacity={.08} strokeWidth={2} isAnimationActive={false}/></AreaChart></ResponsiveContainer>
    </div><p className="chart-unit">Đơn vị: VNĐ</p></div></div>
    <details className="chart-data"><summary>Xem dữ liệu biểu đồ dạng bảng</summary><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Tháng</th><th>Yêu cầu</th><th>Hoàn thành</th><th>Chi phí được chấp nhận</th></tr></thead><tbody>{monthly.map(m=><tr key={m.month}><td className="code-text">{m.month}/{year}</td><td>{m.totalRequests}</td><td>{m.completedRequests}</td><td className="code-text">{formatVND(m.acceptedRevenue)}</td></tr>)}</tbody></table></div></details>
   </section>
   <section className="card overflow-hidden"><header className="section-header"><div><h2 className="section-title">Cần tiếp nhận</h2><p className="section-caption">Kiểm tra thiết bị và gửi báo giá cho khách hàng.</p></div><Link to="/tech/requests" className="text-link inline-flex items-center gap-2">Tất cả phiếu <ArrowUpRight size={16}/></Link></header>
    {loading?<TableSkeleton rows={3} columns={6} label="Đang tải yêu cầu…"/>:pendingList.length?<RequestList requests={pendingList} technician/>:<p className="p-8 text-stone-500">Không có yêu cầu đang chờ tiếp nhận.</p>}
   </section>
  </div>;
}
