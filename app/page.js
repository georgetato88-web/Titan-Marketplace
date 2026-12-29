 "use client";

import { useState } from "react";

const tabs = [
  "Overview", "Marketplace", "Sell Used Oil", "Buy Fresh Oil", "Offers",
  "Orders & Collections", "Rewards", "Register Business", "Business Profile",
  "How It Works", "Help & Support"
];

const usedOilListings = [
  { name: "Restaurant group — used cooking oil", area: "Klerksdorp, North West", volume: "Estimated 180 L", type: "Used oil" },
  { name: "Takeaway kitchen — weekly collection", area: "Potchefstroom, North West", volume: "Estimated 90 L", type: "Used oil" },
  { name: "Hotel kitchen — bulk collection", area: "Rustenburg, North West", volume: "Estimated 320 L", type: "Used oil" }
];

const freshOilProducts = [
  { name: "Refined sunflower oil", supplier: "Verified supplier · Gauteng", pack: "20 L" },
  { name: "Cooking oil — bulk supply", supplier: "Wholesale supplier · South Africa", pack: "Bulk" },
  { name: "Frying oil", supplier: "Food-service supplier · North West", pack: "5 L / 20 L" }
];

function Notice({ children }) {
  if (!children) return null;
  return <p className="notice" role="status">{children}</p>;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [notice, setNotice] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [businessRole, setBusinessRole] = useState("Used oil seller");
  const [location, setLocation] = useState("");
  const [litres, setLitres] = useState("");

  function submitDemo(event, message) {
    event.preventDefault();
    setNotice(message + " This is a demonstration only; information is not yet saved to a database.");
  }

  function changeTab(tab) {
    setActiveTab(tab);
    setNotice("");
  }

  return (
    <main>
      <header className="topbar">
        <button className="brand" onClick={() => changeTab("Overview")} aria-label="Titan Marketplace home">
          <span className="brand-mark">T</span>
          <span className="brand-name">TITAN<small>MARKETPLACE</small></span>
        </button>
        <nav className="desktop-nav" aria-label="Main navigation">
          {tabs.map((tab) => (
            <button key={tab} className={activeTab === tab ? "nav-link selected" : "nav-link"} onClick={() => changeTab(tab)}>
              {tab}
            </button>
          ))}
        </nav>
        <button className="mobile-menu" onClick={() => changeTab("Marketplace")}>Explore</button>
        <button className="header-cta" onClick={() => changeTab("Register Business")}>Register business</button>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">TITAN TRADELINK · BUSINESS EXCHANGE</p>
          <h1>Turning every litre into an <span>opportunity.</span></h1>
          <p className="hero-text">A business-to-business marketplace connecting used cooking oil sellers, collectors, processors and fresh cooking oil suppliers.</p>
          <div className="hero-actions">
            <button className="primary" onClick={() => changeTab("Marketplace")}>Explore marketplace</button>
            <button className="secondary" onClick={() => changeTab("Sell Used Oil")}>List used oil</button>
          </div>
          <p className="microcopy">Built for business. Designed for growth. Inevitably to Succeed.</p>
        </div>
        <div className="hero-panel">
          <div className="panel-top"><span className="live-dot" /> MARKETPLACE PREVIEW</div>
          <div className="metric"><strong>01</strong><span>Connect with verified business partners</span></div>
          <div className="metric"><strong>02</strong><span>Compare collection and supply offers</span></div>
          <div className="metric"><strong>03</strong><span>Coordinate orders and collections</span></div>
          <div className="panel-foot">South Africa first · SADC expansion planned</div>
        </div>
      </section>

      <div className="page-wrap">
        <div className="tab-strip" aria-label="Sections">
          {tabs.map((tab) => (
            <button key={tab} onClick={() => changeTab(tab)} className={activeTab === tab ? "tab active-tab" : "tab"}>{tab}</button>
          ))}
        </div>

        <Notice>{notice}</Notice>

        {activeTab === "Overview" && (
          <>
            <div className="section-heading"><div><p className="eyebrow">THE TITAN NETWORK</p><h2>One marketplace. Multiple opportunities.</h2></div><p>Bring your business into a connected cooking-oil supply chain.</p></div>
            <div className="role-grid">
              {[
                ["01", "Sell used cooking oil", "Restaurants, takeaways, hotels and food businesses can advertise available used oil for collection."],
                ["02", "Collect and buy used oil", "Collectors, recyclers and processors can discover listings and submit competing offers."],
                ["03", "Buy fresh cooking oil", "Food businesses can compare fresh-oil products and supplier offers."],
                ["04", "Supply fresh cooking oil", "Wholesalers and distributors can showcase products and reach business customers."]
              ].map(([n, title, desc]) => <article className="role-card" key={n}><span className="number">{n}</span><h3>{title}</h3><p>{desc}</p></article>)}
            </div>
            <div className="section-heading compact"><div><p className="eyebrow">MARKETPLACE SNAPSHOT</p><h2>Example listings and products</h2></div><button className="text-button" onClick={() => changeTab("Marketplace")}>View marketplace →</button></div>
            <ListingGrid items={usedOilListings} />
          </>
        )}

        {activeTab === "Marketplace" && (
          <><div className="section-heading"><div><p className="eyebrow">DISCOVER OPPORTUNITIES</p><h2>Used oil marketplace</h2></div><p>Example listings for demonstration. No live seller accounts are connected yet.</p></div><ListingGrid items={usedOilListings} /><div className="section-heading compact"><div><p className="eyebrow">FRESH OIL</p><h2>Supplier catalogue</h2></div><button className="text-button" onClick={() => changeTab("Buy Fresh Oil")}>Browse products →</button></div><ProductGrid /></>
        )}

        {activeTab === "Sell Used Oil" && (
          <FormPanel title="Create a used-oil listing" intro="Tell potential collectors what you have available. This preview does not publish or save listings.">
            <form onSubmit={(e) => submitDemo(e, "Your sample used-oil listing has been prepared.")}>
              <Field label="Business name"><input required value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="e.g. ABC Restaurant" /></Field>
              <Field label="Collection location"><input required value={location} onChange={e => setLocation(e.target.value)} placeholder="Town, province" /></Field>
              <Field label="Estimated quantity (litres)"><input required type="number" min="1" value={litres} onChange={e => setLitres(e.target.value)} placeholder="e.g. 200" /></Field>
              <Field label="Collection frequency"><select><option>Once-off</option><option>Weekly</option><option>Fortnightly</option><option>Monthly</option></select></Field>
              <button className="primary" type="submit">Preview listing</button>
            </form>
          </FormPanel>
        )}

        {activeTab === "Buy Fresh Oil" && (
          <><div className="section-heading"><div><p className="eyebrow">SUPPLIER DIRECTORY</p><h2>Buy fresh cooking oil</h2></div><p>Explore sample products. Supplier pricing and checkout are not connected.</p></div><ProductGrid /></>
        )}

        {activeTab === "Offers" && <InfoPanel title="Offers and negotiations" text="The planned workflow will allow collectors and buyers to submit offers against a listing. A seller will be able to compare offers and accept one. Live offers and offer acceptance require the database and user accounts to be connected." />}
        {activeTab === "Orders & Collections" && <InfoPanel title="Orders and collection tracking" text="The planned order workflow will record accepted offers, collection appointments, collected quantities and completion confirmations. No real orders or collection events are being created in this preview." />}
        {activeTab === "Rewards" && <InfoPanel title="Supplier rewards and discounts" text="The planned rewards area will display supplier-funded promotions and discounts. Rewards balances, redemptions and payment processing are not active in this preview." />}

        {activeTab === "Register Business" && (
          <FormPanel title="Register your business" intro="This is a front-end preview. Submitting this form will not create an account until authentication and the database are connected.">
            <form onSubmit={(e) => submitDemo(e, "Your sample registration has been prepared.")}>
              <Field label="Registered business name"><input required value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="Business name" /></Field>
              <Field label="Business email"><input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@business.co.za" /></Field>
              <Field label="Business location"><input required value={location} onChange={e => setLocation(e.target.value)} placeholder="Town, province, country" /></Field>
              <Field label="Business role"><select value={businessRole} onChange={e => setBusinessRole(e.target.value)}><option>Used oil seller</option><option>Used oil collector / buyer</option><option>Recycler / processor</option><option>Fresh oil supplier</option><option>Fresh oil business buyer</option><option>Multiple roles</option></select></Field>
              <button className="primary" type="submit">Preview registration</button>
            </form>
          </FormPanel>
        )}

        {activeTab === "Business Profile" && <InfoPanel title="Business profile" text="A registered business profile will hold company details, contact information, operating locations, verification status and selected marketplace roles. Sign-in and saved profiles are not connected yet." />}
        {activeTab === "How It Works" && <InfoPanel title="How Titan Marketplace works" text="1. Register a business. 2. Select one or more marketplace roles. 3. Create a used-oil listing or browse fresh-oil products. 4. Receive or submit offers. 5. Confirm the order and collection. 6. Record actual quantities and completion. These are planned workflows, not live transactions in this preview." />}
        {activeTab === "Help & Support" && <InfoPanel title="Help and support" text="For project enquiries, contact Titan Tradelink (Pty) Ltd at titantradelink@outlook.com. Marketplace support tickets and account assistance will be added in a later development phase." />}
      </div>

      <footer><div className="footer-brand">TITAN MARKETPLACE</div><p>Titan Tradelink (Pty) Ltd · Inevitably to Succeed</p><small>Marketplace demonstration · No live transactions or payments are processed.</small></footer>
    </main>
  );
}

function ListingGrid({ items }) {
  return <div className="cards">{items.map((item) => <article className="listing-card" key={item.name}><div className="card-tag">{item.type}</div><h3>{item.name}</h3><p>{item.area}</p><div className="card-bottom"><strong>{item.volume}</strong><span>Sample listing</span></div></article>)}</div>;
}

function ProductGrid() {
  return <div className="cards">{freshOilProducts.map((item) => <article className="listing-card product-card" key={item.name}><div className="card-tag orange-tag">Fresh oil</div><h3>{item.name}</h3><p>{item.supplier}</p><div className="card-bottom"><strong>{item.pack}</strong><span>Sample product</span></div></article>)}</div>;
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function FormPanel({ title, intro, children }) {
  return <section className="form-panel"><p className="eyebrow">BUSINESS WORKSPACE</p><h2>{title}</h2><p className="panel-intro">{intro}</p>{children}</section>;
}

function InfoPanel({ title, text }) {
  return <section className="info-panel"><p className="eyebrow">TITAN MARKETPLACE</p><h2>{title}</h2><p>{text}</p></section>;
}
