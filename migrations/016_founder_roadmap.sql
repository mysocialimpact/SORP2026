BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS research_console.roadmap_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seed_key text UNIQUE,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 240),
  description text NOT NULL,
  reason text NOT NULL,
  priority text NOT NULL CHECK (priority IN ('P0','P1','P2','P3')),
  status text NOT NULL CHECK (status IN ('Backlog','Planned','In progress','Awaiting verification','Completed','Blocked','Deferred')),
  area text NOT NULL,
  criteria text NOT NULL,
  notes text NOT NULL DEFAULT '',
  github_url text NOT NULL DEFAULT '',
  evidence text NOT NULL DEFAULT '',
  added_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  archived boolean NOT NULL DEFAULT false,
  revision integer NOT NULL DEFAULT 1,
  CHECK ((status='Completed') = (completed_at IS NOT NULL)),
  CHECK (status <> 'Completed' OR (length(btrim(evidence)) > 0 AND length(btrim(criteria)) > 0))
);
CREATE TABLE IF NOT EXISTS research_console.product_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_key text UNIQUE NOT NULL,
  assessed_on date NOT NULL,
  assessment_type text NOT NULL,
  caveat text NOT NULL,
  target numeric(3,1) NOT NULL,
  scores jsonb NOT NULL
);
INSERT INTO research_console.product_assessments(review_key,assessed_on,assessment_type,caveat,target,scores)
VALUES ('independent-2026-12-03','2026-12-03','Independent AI-assisted qualitative assessment',
  'Visual and usability scores are provisional pending live browser testing and real user feedback. The overall target depends on demonstrated improvements and genuine user validation.',9.6,
  '{"Overall strategic and product assessment":8.8,"Quality of the underlying idea":9.3,"Website experience":8.2,"Social impact potential":9.5,"Commercial potential":8.8,"Professional credibility":8.4,"Ease of getting started":7.5,"Navigation and information architecture":7.9,"Clarity of proposition":8.6,"Warmth and personality":9.2,"Trust and transparency":8.3,"Market timing":9.6}'::jsonb)
ON CONFLICT (review_key) DO NOTHING;
INSERT INTO research_console.roadmap_items(seed_key,title,description,reason,priority,status,area,criteria)
VALUES
('0-1', 'Working Google sign-in', 'Sign in to the existing account with Google.', 'Users can resume saved work with their Google identity.', 'P0', 'Blocked', 'Authentication', 'A real Google round trip returns to the requested tool with the same account ID and saved work.'),
('0-2', 'Working Apple sign-in', 'Support Sign in with Apple, including private relay addresses.', 'Users on Apple devices need a supported sign-in option.', 'P0', 'Blocked', 'Authentication', 'Verify an Apple consent, callback, session and return journey in Safari.'),
('0-3', 'Consistent authentication across the platform', 'Use the same choices on login and registration and preserve the requested destination.', 'A predictable entry reduces abandoned sign-ins.', 'P0', 'Awaiting verification', 'Authentication', 'Exercise all three methods from both entry points and a protected deep link.'),
('0-4', 'Visible Founder View for Marcus', 'Expose the existing control centre in authenticated navigation.', 'Marcus needs direct access from each product.', 'P0', 'Awaiting verification', 'Founder View', 'Verify founder-only navigation and server denial for an ordinary user.'),
('0-5', 'Persistent founder roadmap', 'Store improvements, criteria and verification evidence in the existing database.', 'A durable record makes outstanding work visible.', 'P0', 'Awaiting verification', 'Founder View', 'Create, edit, defer, archive and reload a roadmap item as founder.'),
('0-6', 'Correct existing content inconsistencies', 'Align public product descriptions with the available tools.', 'Conflicting descriptions undermine trust.', 'P0', 'Awaiting verification', 'Website', 'Check the homepage, product page and saved review descriptions against their destinations.'),
('0-7', 'Preserve and consolidate existing marketing and growth functionality', 'Connect the existing growth channels and research console to Founder View.', 'Preserve previous marketing work in one place.', 'P0', 'Awaiting verification', 'Growth', 'Open the existing marketing workspaces from an authorised founder session.'),
('1-1', 'Demonstrate Ask SORP answer quality through real examples with official references', 'Publish representative answers with official references.', 'Visitors need evidence of answer quality.', 'P1', 'Backlog', 'Ask SORP', 'Review each example against its cited source.'),
('1-2', 'Show examples of completed readiness assessments', 'Publish a completed example with its assumptions and scope.', 'A sample helps visitors understand the result.', 'P1', 'Backlog', 'Readiness', 'Validate the example with a charity or adviser.'),
('1-3', 'Show examples of completed impact report reviews', 'Publish a completed example of each report review.', 'Visitors need to see the deliverable.', 'P1', 'Backlog', 'Impact reports', 'Verify that the examples reflect the current methodology.'),
('1-4', 'Reduce unnecessary registration friction', 'Identify and remove avoidable registration steps.', 'Unnecessary steps can interrupt first use.', 'P1', 'Backlog', 'Onboarding', 'Compare observed task completion before and after a change.'),
('1-5', 'Make it immediately clear which tools are free', 'Label free tools, allowances and paid services at their entry points.', 'Visitors need to understand costs before starting.', 'P1', 'Backlog', 'Pricing', 'Check each label against the active pricing guide.'),
('1-6', 'Explain the scope and limitations of each assessment', 'State the scope and limitations beside each assessment.', 'Users need to interpret results appropriately.', 'P1', 'Backlog', 'Assessments', 'Review each description against its assessment methodology.'),
('1-7', 'Strengthen communication around confidentiality, data protection and AI accuracy', 'Explain confidentiality, data handling and the limits of AI findings.', 'Charities need informed consent about their information.', 'P1', 'Backlog', 'Trust', 'Check statements against actual processing and user feedback.'),
('1-8', 'Make the accountant and adviser collaboration proposition exceptionally clear', 'Explain who can collaborate and how charities authorise access.', 'Partners need to understand the collaboration workflow.', 'P1', 'Backlog', 'Advisers', 'Test comprehension with a charity and an adviser.'),
('2-1', 'Collect genuine feedback from charities, accountants and advisers', 'Gather first-hand feedback from each audience.', 'Observed experience can guide priorities.', 'P2', 'Backlog', 'Feedback', 'Record dated feedback and its audience with consent.'),
('2-2', 'Obtain authentic testimonials with permission', 'Collect testimonials approved for publication.', 'External evidence helps visitors judge credibility.', 'P2', 'Backlog', 'Marketing', 'Record explicit permission and approved wording.'),
('2-3', 'Track onboarding completion and abandonment', 'Measure entry, completion and abandonment.', 'Drop-off needs a measurable baseline.', 'P2', 'Backlog', 'Onboarding', 'Validate event definitions and compare recorded journeys.'),
('2-4', 'Track repeat usage and engagement', 'Measure return visits to tools using privacy-conscious metrics.', 'Repeat use helps identify sustained value.', 'P2', 'Backlog', 'Engagement', 'Verify aggregate repeat usage against dated activity.'),
('2-5', 'Monitor which tools deliver the most value', 'Compare tool usage with user-reported benefit.', 'Usage alone cannot establish value.', 'P2', 'Backlog', 'Product usage', 'Review product-level evidence and feedback together.'),
('2-6', 'Establish evidence of the platform''s own social impact', 'Document outcomes attributable to the platform, with limitations.', 'The platform needs evidence of its own impact.', 'P2', 'Backlog', 'Social impact', 'Record a verified outcome, source, date and consent.'),
('2-7', 'Explore professional partnerships and referrals', 'Investigate referrals and professional collaborations.', 'Trusted partners can support adoption.', 'P2', 'Backlog', 'Partnerships', 'Record a genuine partner discussion and follow-up decision.'),
('3-1', 'Simplify navigation where user evidence supports doing so', 'Review navigation tasks with users before simplifying menus.', 'Observed friction should guide changes.', 'P3', 'Backlog', 'Navigation', 'Document task evidence and retest the revised navigation.'),
('3-2', 'Improve the relationship between the individual products', 'Clarify how tools relate and how users move between them.', 'Context helps users choose their next step.', 'P3', 'Backlog', 'Products', 'Test a cross-product journey with representative users.'),
('3-3', 'Refine mobile usability', 'Refine key tasks on small screens and touch devices.', 'Mobile users need accessible controls and readable results.', 'P3', 'Backlog', 'Mobile', 'Test identified issues on representative devices.'),
('3-4', 'Conduct accessibility testing', 'Audit key journeys using keyboard and assistive technology.', 'People need equal access to assessments.', 'P3', 'Backlog', 'Accessibility', 'Record findings and retest the fixes.'),
('3-5', 'Optimise performance', 'Measure and improve the slowest user journeys.', 'Response times affect completion.', 'P3', 'Backlog', 'Performance', 'Compare repeatable measurements against a recorded baseline.'),
('3-6', 'Improve the experience based on observed user behaviour', 'Refine the experience using observed behaviour and feedback.', 'Development should address demonstrated needs.', 'P3', 'Backlog', 'Experience', 'Link a change to an observation and a follow-up evaluation.')
ON CONFLICT (seed_key) DO NOTHING;
REVOKE ALL ON research_console.roadmap_items, research_console.product_assessments FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE ON research_console.roadmap_items TO sorp_console_runtime;
GRANT SELECT ON research_console.product_assessments TO sorp_console_runtime;
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='sorp_backup_reader') THEN
    GRANT SELECT ON research_console.roadmap_items, research_console.product_assessments TO sorp_backup_reader;
  END IF;
END $$;
INSERT INTO research_console.migrations(version) VALUES ('016-founder-roadmap') ON CONFLICT DO NOTHING;
COMMIT;
