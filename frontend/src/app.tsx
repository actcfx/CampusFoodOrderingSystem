// FR-01–FR-33, NFR-01
// AT-01–AT-50
// UML: Student UI, Merchant Back Office, Administration System, UC_Login, UC_Register, CartLine.
import { Administration, RoleGate, SignIn, StudentRegistration } from './account-pages';
import { MerchantBackOffice } from './catalog-page';
import { OrderingFront } from './ordering-front';
import { OrderList, OrderPage } from './order-pages';
import './styles.css';

export function App() {
  const details = window.location.pathname.match(/^\/(student|merchant)\/orders\/([^/]+)$/);
  if (details) {
    const role = details[1] as 'student' | 'merchant';
    return <RoleGate role={role}><OrderPage orderId={decodeURIComponent(details[2])} merchant={role === 'merchant'} result={role === 'student' && new URLSearchParams(window.location.search).get('result') === '1'} /></RoleGate>;
  }
  switch (window.location.pathname) {
    case '/': return <OrderingFront />;
    case '/student/orders': return <RoleGate role="student"><OrderList /></RoleGate>;
    case '/merchant/orders': return <RoleGate role="merchant"><OrderList merchant /></RoleGate>;
    case '/student/sign-in': return <SignIn role="student" />;
    case '/student/register': return <StudentRegistration />;
    case '/merchant/sign-in': return <SignIn role="merchant" />;
    case '/administration/sign-in': return <SignIn role="administrator" />;
    case '/merchant': return <RoleGate role="merchant"><MerchantBackOffice /></RoleGate>;
    case '/administration': return <RoleGate role="administrator"><Administration /></RoleGate>;
    default: return <main><a href="/">返回點餐前台</a></main>;
  }
}
