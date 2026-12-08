// FR-01–FR-15, FR-18–FR-21, FR-32, NFR-01
// AT-01–AT-24, AT-32, AT-38, AT-40–AT-43, AT-49
// UML: Student UI, Merchant Back Office, Administration System, UC_Login, UC_Register, CartLine.
import { Administration, RoleGate, SignIn, StudentRegistration } from './account-pages';
import { MerchantBackOffice } from './catalog-page';
import { OrderingFront } from './ordering-front';
import './styles.css';

export function App() {
  switch (window.location.pathname) {
    case '/': return <OrderingFront />;
    case '/student/sign-in': return <SignIn role="student" />;
    case '/student/register': return <StudentRegistration />;
    case '/merchant/sign-in': return <SignIn role="merchant" />;
    case '/administration/sign-in': return <SignIn role="administrator" />;
    case '/merchant': return <RoleGate role="merchant"><MerchantBackOffice /></RoleGate>;
    case '/administration': return <RoleGate role="administrator"><Administration /></RoleGate>;
    default: return <main><a href="/">返回點餐前台</a></main>;
  }
}
