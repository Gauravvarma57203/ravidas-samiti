-- CSV for Excel. The \FEFF mark makes Excel read Hindi correctly, and text that
-- starts with = + - @ gets a leading ' so Excel cannot run it as a formula.
copy (
  select ref as U&"\FEFFसंदेश क्रमांक",
         to_char(created_at at time zone 'Asia/Kolkata', 'DD-MM-YYYY HH24:MI') as "समय",
         case reason when 'satsang' then 'सत्संग' when 'darbar' then 'दरबार' when 'programme' then 'अन्य कार्यक्रम'
                     when 'complaint' then 'शिकायत' else 'अन्य' end as "कारण",
         regexp_replace(name, '^([=+@\t\r-])', '''\1') as "नाम",
         '''' || phone as "मोबाइल",
         regexp_replace(place, '^([=+@\t\r-])', '''\1') as "स्थान",
         to_char(event_date, 'DD-MM-YYYY') as "कार्यक्रम तारीख",
         regexp_replace(message, '^([=+@\t\r-])', '''\1') as "संदेश"
  from contact_message order by id desc
) to stdout with (format csv, header);
