import React, { Suspense, lazy } from 'react';
import './base.css';
import { createRoot } from 'react-dom/client';
const PublicApp = lazy(() => import('./PublicApp.jsx'));
const AdminApp = lazy(() => import('./AdminApp.jsx'));
class Boundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  render() {
    if (this.state.error) return <main style={{maxWidth:600,margin:'12vh auto',padding:24,fontFamily:'system-ui'}}><h1>De pagina kon niet worden geladen</h1><p>Ververs de pagina om opnieuw te proberen. Uw opgeslagen afspraken blijven behouden.</p><button onClick={()=>location.reload()} style={{padding:14}}>Pagina vernieuwen</button><p><a href="tel:+31654331250">Neem telefonisch contact op</a></p></main>;
    return this.props.children;
  }
}
createRoot(document.getElementById('root')).render(<Boundary><Suspense fallback={<div role="status" style={{padding:48,textAlign:'center',fontFamily:'system-ui'}}>Een moment…</div>}>{location.pathname.startsWith('/beheer') ? <AdminApp/> : <PublicApp/>}</Suspense></Boundary>);
