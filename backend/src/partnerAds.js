import { query } from './db.js';

const SIDEBAR_SLOT = 'sidebar-home';

function clickUrlOf(company) {
  const site = String(company.website || '').trim();
  if (site && !site.includes('example.com')) return site;
  return '/sponsor';
}

async function sidebarSlotId() {
  const { rows } = await query(`SELECT id FROM ad_slots WHERE code = $1`, [SIDEBAR_SLOT]);
  return rows[0]?.id || null;
}

async function deactivateCompanySidebarAds(companyId) {
  await query(
    `UPDATE ad_creatives cr
     SET active = FALSE
     FROM ad_campaigns ca, ad_slots s
     WHERE cr.campaign_id = ca.id
       AND cr.slot_id = s.id
       AND ca.company_id = $1
       AND s.code = $2`,
    [companyId, SIDEBAR_SLOT]
  );
}

/**
 * Un partner con logo compare in sidebar e nel banner pubblicitario.
 * Se manca il logo o è disattivato, toglie il banner dalla sidebar.
 */
export async function syncPartnerSidebarAd(company) {
  if (!company?.id) return;
  const slotId = await sidebarSlotId();
  if (!slotId) return;

  const logo = String(company.logo_url || '').trim();
  const visible = company.active !== false && Boolean(logo);
  if (!visible) {
    await deactivateCompanySidebarAds(company.id);
    return;
  }

  const title = company.name || 'Partner';
  const clickUrl = clickUrlOf(company);

  const existing = await query(
    `SELECT cr.id, cr.campaign_id
     FROM ad_creatives cr
     JOIN ad_campaigns ca ON ca.id = cr.campaign_id
     WHERE ca.company_id = $1 AND cr.slot_id = $2
     ORDER BY cr.created_at ASC`,
    [company.id, slotId]
  );

  if (existing.rows.length) {
    const seenCampaigns = new Set();
    for (const row of existing.rows) {
      if (seenCampaigns.has(row.campaign_id)) continue;
      seenCampaigns.add(row.campaign_id);
      await query(
        `UPDATE ad_campaigns
         SET status = 'active', ends_at = NULL, starts_at = COALESCE(starts_at, NOW() - INTERVAL '1 day')
         WHERE id = $1`,
        [row.campaign_id]
      );
    }
    await query(
      `UPDATE ad_creatives
       SET title = $1, image_url = $2, click_url = $3, kind = 'banner', active = TRUE
       WHERE id = $4`,
      [title, logo, clickUrl, existing.rows[0].id]
    );
    for (const extra of existing.rows.slice(1)) {
      await query(`UPDATE ad_creatives SET active = FALSE WHERE id = $1`, [extra.id]);
    }
    return;
  }

  let campaign = await query(
    `SELECT id FROM ad_campaigns
     WHERE company_id = $1 AND name = $2
     LIMIT 1`,
    [company.id, `Partner · ${title}`]
  );
  if (!campaign.rows.length) {
    campaign = await query(
      `INSERT INTO ad_campaigns (company_id, name, status, starts_at, ends_at, priority)
       VALUES ($1, $2, 'active', NOW() - INTERVAL '1 day', NULL, 10)
       RETURNING id`,
      [company.id, `Partner · ${title}`]
    );
  } else {
    await query(`UPDATE ad_campaigns SET status = 'active', ends_at = NULL WHERE id = $1`, [
      campaign.rows[0].id,
    ]);
  }

  await query(
    `INSERT INTO ad_creatives
       (campaign_id, slot_id, title, image_url, click_url, kind, active)
     VALUES ($1, $2, $3, $4, $5, 'banner', TRUE)`,
    [campaign.rows[0].id, slotId, title, logo, clickUrl]
  );
}

export async function syncAllPartnerSidebarAds() {
  const { rows } = await query(
    `SELECT id, name, logo_url, website, active FROM companies ORDER BY name`
  );
  for (const company of rows) {
    await syncPartnerSidebarAd(company);
  }
}
