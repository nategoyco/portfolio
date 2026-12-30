import Home from './Home';
import All from './All';
import Big from './Big';
import Services from './Services';
import Pricing from './Pricing';
import About from './About';
import Book from './Book';
import Contact from './Contact';
import Footer from './Footer';

export default function Main() {
  return (
    <main >{"\n"}<Home/>{"\n\n"}{"\n"}<All/>{"\n"}<Big/>{"\n\n"}{"\n"}<Services/>{"\n\n"}<Pricing/>{"\n\n"}{"\n"}<About/>{"\n\n"}<Book/>{"\n"}<Contact/>{"\n"}<Footer/>{"\n"}</main>
  );
}
