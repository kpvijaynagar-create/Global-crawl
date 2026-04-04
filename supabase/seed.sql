-- NAT Global — Seed Data
-- Run this in Supabase SQL Editor after schema.sql

-- Companies
insert into companies (slug, name, sector, hq, description, demand_score, demand_tier, target_markets, est_sqft_min, est_sqft_max) values
('blackrock-india', 'BlackRock India', 'Asset Management', 'Mumbai', 'World''s largest asset manager expanding India operations via Jio Financial Services JV.', 88, 'CRITICAL', array['Worli','BKC','Goregaon'], 80000, 150000),
('morgan-stanley-india', 'Morgan Stanley India', 'Investment Banking', 'Mumbai', 'Global IB consolidating Mumbai operations into single large campus.', 82, 'CRITICAL', array['Goregaon','BKC'], 900000, 1200000),
('idfc-first-bank', 'IDFC First Bank', 'Banking', 'Mumbai', 'Post-merger expansion following IDFC Ltd merger completion.', 74, 'HIGH', array['Goregaon','BKC','Lower Parel'], 50000, 120000),
('deloitte-india', 'Deloitte India', 'Professional Services', 'Mumbai', '50,000 hire plan announced Dec 2023 driving Mumbai office expansion.', 78, 'CRITICAL', array['Lower Parel','BKC','Goregaon'], 100000, 250000),
('barclays-india', 'Barclays India', 'Investment Banking', 'Mumbai', 'Absorbed Credit Suisse India team, expanding Worli presence.', 71, 'HIGH', array['Worli','BKC'], 30000, 80000),
('starlink-india', 'Starlink India (SpaceX)', 'Telecommunications', 'Mumbai', 'DoT spectrum filing + active hiring signals Mumbai office setup.', 62, 'HIGH', array['BKC','Andheri'], 1000, 5000),
('apple-india', 'Apple India', 'Technology', 'Mumbai', 'BKC retail store Apr 2023 followed by BKC office lease Dec 2024.', 68, 'HIGH', array['BKC'], 20000, 60000),
('bnp-paribas-india', 'BNP Paribas India', 'Banking', 'Mumbai', 'Chennai GCC expansion 2023 followed by record BKC lease at ₹811/sqft.', 76, 'CRITICAL', array['BKC'], 40000, 100000),
('jp-morgan-india', 'JP Morgan India', 'Investment Banking', 'Mumbai', 'Ongoing GCC expansion with multiple Mumbai micro-market leases.', 80, 'CRITICAL', array['BKC','Lower Parel','Worli'], 150000, 400000),
('nielsen-india', 'Nielsen India', 'Data & Analytics', 'Mumbai', 'Post-restructuring India consolidation driving Mumbai office demand.', 55, 'HIGH', array['Lower Parel','Worli'], 20000, 60000),
('hdfc-bank', 'HDFC Bank', 'Banking', 'Mumbai', 'Post HDFC Ltd merger integration driving large-scale office consolidation.', 72, 'HIGH', array['BKC','Lower Parel','Nariman Point'], 200000, 500000),
('icici-securities', 'ICICI Securities', 'Financial Services', 'Mumbai', 'Delisting + parent integration driving office space rationalization.', 48, 'MEDIUM', array['BKC','Lower Parel'], 30000, 80000),
('imc-financial-markets', 'IMC Financial Markets', 'Trading / HFT', 'Mumbai', 'Prior IGR lease trail + ₹700/sqft BKC record lease signals aggressive expansion.', 65, 'HIGH', array['BKC'], 10000, 30000),
('sbi-india', 'State Bank of India', 'Banking', 'Mumbai', 'Digital transformation initiative driving new tech hub office demand.', 58, 'HIGH', array['Nariman Point','BKC','Navi Mumbai'], 100000, 300000),
('google-india', 'Google India', 'Technology', 'Mumbai', 'AI expansion + Gemini India team buildout driving Mumbai office demand.', 70, 'HIGH', array['BKC','Powai'], 50000, 150000)
on conflict (slug) do nothing;

-- Signals
insert into signals (company_slug, signal_date, signal_type, headline, detail, source, source_url, verified, confidence) values
('blackrock-india', '2023-07-15', 'jv_announcement', 'BlackRock and Jio Financial Services announce asset management JV', 'BlackRock and Jio Financial Services Ltd announced a 50:50 JV to launch a mutual fund business in India, requiring significant Mumbai office infrastructure.', 'Economic Times', 'https://economictimes.indiatimes.com', true, 95),
('blackrock-india', '2024-01-10', 'hiring', 'BlackRock India hiring 1,200+ across Mumbai for JV buildout', 'LinkedIn and Naukri show 1,200+ active job postings for BlackRock India across Mumbai, covering fund management, compliance, technology and operations roles.', 'LinkedIn Jobs', null, true, 88),
('blackrock-india', '2024-08-20', 'lease_registered', 'BlackRock registers office lease in Worli, Mumbai', 'IGR Maharashtra records show BlackRock India registering a commercial lease in Worli micro-market, consistent with JV operational setup.', 'IGR Maharashtra', null, true, 98),
('blackrock-india', '2025-02-14', 'lease_registered', 'BlackRock takes additional space in Goregaon for back-office operations', 'Second IGR-registered lease in Goregaon confirms BlackRock''s dual-location Mumbai strategy — front office in Worli, operations in Goregaon.', 'IGR Maharashtra', null, true, 97),
('morgan-stanley-india', '2020-07-22', 'expansion_announcement', 'Morgan Stanley announces India office consolidation strategy', 'Morgan Stanley India announced plans to consolidate multiple Mumbai offices into a single large campus to improve operational efficiency.', 'Business Standard', null, true, 90),
('morgan-stanley-india', '2024-08-15', 'lease_registered', 'Morgan Stanley registers 1.1M sqft lease in Goregaon — largest single office lease in Mumbai history', 'IGR Maharashtra records confirm Morgan Stanley India''s 1.1 million sqft lease registration in Goregaon, the largest single office lease transaction in Mumbai''s history.', 'IGR Maharashtra', null, true, 99),
('idfc-first-bank', '2022-06-01', 'expansion_announcement', 'IDFC First Bank announces branch and headcount expansion plan', 'IDFC First Bank announced plans to expand branch network and increase headcount by 30% over 2 years, implying significant office space demand in Mumbai.', 'Business Standard', null, true, 85),
('idfc-first-bank', '2023-10-03', 'merger_acquisition', 'IDFC Ltd merger with IDFC First Bank approved by NCLT', 'NCLT approved the reverse merger of IDFC Ltd into IDFC First Bank, creating a larger entity requiring office space consolidation and expansion.', 'Economic Times', null, true, 95),
('idfc-first-bank', '2024-07-18', 'lease_registered', 'IDFC First Bank registers large office lease in Goregaon', 'Post-merger IGR registration confirms IDFC First Bank''s Goregaon office expansion.', 'IGR Maharashtra', null, true, 97),
('deloitte-india', '2023-12-05', 'hiring', 'Deloitte India announces plan to hire 50,000 people over 3 years', 'Deloitte India CEO announced a 50,000-person hiring plan across India over 3 years, with Mumbai as the primary hub.', 'Economic Times', null, true, 92),
('deloitte-india', '2024-09-12', 'lease_registered', 'Deloitte registers new Mumbai office lease — 9 months after hiring announcement', 'IGR Maharashtra confirms Deloitte''s new Mumbai office lease registration, exactly 9 months after the 50,000-hire announcement.', 'IGR Maharashtra', null, true, 96),
('barclays-india', '2023-10-15', 'hiring', 'Barclays India absorbs Credit Suisse India team post-UBS acquisition', 'Following UBS''s acquisition of Credit Suisse, Barclays India hired key Credit Suisse India bankers including MD-level talent.', 'Bloomberg', null, true, 90),
('barclays-india', '2024-01-22', 'lease_registered', 'Barclays registers Worli office lease — 3 months after Credit Suisse hire wave', 'IGR Maharashtra confirms Barclays India''s Worli lease registration, just 3 months after the Credit Suisse talent absorption.', 'IGR Maharashtra', null, true, 98),
('starlink-india', '2023-11-01', 'regulatory_filing', 'Starlink India receives DoT spectrum allocation approval', 'Department of Telecommunications granted Starlink India spectrum allocation, a prerequisite for commercial operations requiring a registered India office.', 'DoT India / Economic Times', null, true, 95),
('starlink-india', '2024-06-05', 'lease_registered', 'Starlink India registers 1,294 sqft office lease in Mumbai', 'IGR Maharashtra confirms Starlink India''s 1,294 sqft Mumbai office registration — confirms physical India presence ahead of commercial launch.', 'IGR Maharashtra', null, true, 99),
('apple-india', '2023-04-18', 'expansion_announcement', 'Apple opens first India retail store in BKC Mumbai', 'Apple inaugurated its first India retail store at BKC Mumbai, signaling long-term India commitment and implying back-office/support infrastructure needs.', 'Reuters', null, true, 99),
('apple-india', '2024-12-10', 'lease_registered', 'Apple India registers BKC office lease — 18 months after retail store opening', 'IGR Maharashtra confirms Apple India''s BKC office lease, 18 months after the retail store signal.', 'IGR Maharashtra', null, true, 97),
('bnp-paribas-india', '2023-08-20', 'expansion_announcement', 'BNP Paribas announces Chennai GCC expansion, signals Mumbai front-office growth', 'BNP Paribas India announced expansion of its Chennai Global Capability Centre, with simultaneous signals of Mumbai front-office team growth.', 'Business Standard', null, true, 88),
('bnp-paribas-india', '2025-01-15', 'lease_registered', 'BNP Paribas registers BKC lease at record ₹811/sqft — highest in Mumbai CRE history', 'IGR Maharashtra confirms BNP Paribas India''s BKC lease at ₹811/sqft, the highest per-sqft rent ever recorded in Mumbai commercial real estate.', 'IGR Maharashtra / Propstack', null, true, 99),
('jp-morgan-india', '2023-05-10', 'expansion_announcement', 'JP Morgan India announces GCC expansion — 5,000 new hires planned', 'JP Morgan India announced plans to expand its Mumbai GCC with 5,000 additional hires over 2 years.', 'Economic Times', null, true, 92),
('jp-morgan-india', '2024-03-20', 'lease_registered', 'JP Morgan registers additional BKC office space', 'IGR Maharashtra confirms JP Morgan India''s additional BKC lease, consistent with GCC expansion announcement.', 'IGR Maharashtra', null, true, 96),
('imc-financial-markets', '2023-09-01', 'lease_registered', 'IMC Financial Markets registers BKC lease at ₹700/sqft — then-record rent', 'IGR Maharashtra records show IMC Financial Markets registering a BKC lease at ₹700/sqft, which was a record at the time.', 'IGR Maharashtra / Propstack', null, true, 99),
('hdfc-bank', '2023-07-01', 'merger_acquisition', 'HDFC Ltd merges into HDFC Bank — India''s largest ever merger', 'HDFC Ltd''s merger into HDFC Bank created India''s largest private bank, requiring massive office space consolidation and expansion across Mumbai.', 'SEBI / Economic Times', null, true, 99),
('google-india', '2024-01-25', 'expansion_announcement', 'Google India announces AI research hub expansion in Mumbai', 'Google India announced expansion of its Mumbai AI research team as part of the global Gemini rollout, requiring additional office infrastructure in BKC.', 'Mint', null, true, 85),
('google-india', '2024-06-10', 'hiring', 'Google India posting 300+ AI/ML roles in Mumbai', 'LinkedIn shows Google India with 300+ active AI, ML, and cloud engineering job postings in Mumbai.', 'LinkedIn Jobs', null, true, 88)
on conflict do nothing;

-- Lease Records
insert into lease_records (company_slug, lease_date, area_sqft, rent_per_sqft, micro_market, building, source) values
('morgan-stanley-india', '2024-08-15', 1100000, 95, 'Goregaon', 'Mindspace Business Park', 'IGR Maharashtra'),
('bnp-paribas-india', '2025-01-15', 45000, 811, 'BKC', null, 'IGR Maharashtra / Propstack'),
('imc-financial-markets', '2023-09-01', 12000, 700, 'BKC', null, 'IGR Maharashtra / Propstack'),
('starlink-india', '2024-06-05', 1294, 180, 'BKC', null, 'IGR Maharashtra'),
('barclays-india', '2024-01-22', 35000, 280, 'Worli', null, 'IGR Maharashtra'),
('deloitte-india', '2024-09-12', 120000, 160, 'Lower Parel', null, 'IGR Maharashtra'),
('apple-india', '2024-12-10', 25000, 450, 'BKC', null, 'IGR Maharashtra'),
('blackrock-india', '2024-08-20', 85000, 290, 'Worli', null, 'IGR Maharashtra'),
('idfc-first-bank', '2024-07-18', 75000, 130, 'Goregaon', null, 'IGR Maharashtra')
on conflict do nothing;

-- Update company_id foreign keys
update signals s set company_id = c.id from companies c where c.slug = s.company_slug;
update lease_records l set company_id = c.id from companies c where c.slug = l.company_slug;

-- Micro market stats
insert into micro_market_stats (market, active_companies, total_est_sqft, avg_demand_score, critical_count, high_count, medium_count, watch_count) values
('BKC', 9, 1200000, 74.2, 4, 5, 0, 0),
('Worli', 3, 260000, 72.3, 1, 2, 0, 0),
('Lower Parel', 3, 430000, 67.0, 1, 2, 0, 0),
('Goregaon', 3, 1470000, 81.3, 2, 1, 0, 0),
('Nariman Point', 2, 800000, 65.0, 0, 2, 0, 0),
('Andheri', 1, 5000, 62.0, 0, 1, 0, 0),
('Powai', 1, 150000, 70.0, 0, 1, 0, 0),
('Navi Mumbai', 1, 300000, 58.0, 0, 1, 0, 0)
on conflict (market) do update set
  active_companies = excluded.active_companies,
  total_est_sqft = excluded.total_est_sqft,
  avg_demand_score = excluded.avg_demand_score,
  critical_count = excluded.critical_count,
  high_count = excluded.high_count;
