import { describe, it, expect } from 'vitest';
import { stripHtml, decodeEntities } from '../../supabase/functions/_shared/ingest.ts';
import { summaryLine, textBlocks, tidyText } from '../../supabase/functions/_shared/tidy.ts';

describe('tidyText', () => {
  it('leaves one blank line at most, whatever hides in the empty lines', () => {
    expect(tidyText('One. \n \n\n \r\n\u00a0\n Two.\r\nThree.')).toBe('One.\n\nTwo.\nThree.');
  });

  it('keeps list items together and joins a bullet to its text', () => {
    expect(tidyText('You will:\n\n \n•  Teach \n\n• \n Write papers \n \n\nMore.'))
      .toBe('You will:\n\n• Teach\n• Write papers\n\nMore.');
    expect(tidyText('• \n\n• \n \n•')).toBe('');
  });

  it('drops the menus and buttons of the site around the advert, and nothing else', () => {
    expect(tidyText('-->\n Skip to Main Content \n Toggle navigation\n• \n Home \n• IU East >> \n We help people find a home.\nHelp'))
      .toBe('We help people find a home.');
  });

  it('rejoins a sentence the layout broke, but not a short heading and what follows', () => {
    expect(tidyText('• \n We offer at least € 3.204\n \n to at most € 4.051\n gross a month. \n\n Your profile\n you like data'))
      .toBe('• We offer at least € 3.204 to at most € 4.051 gross a month.\n\nYour profile\nyou like data');
  });

  it('drops icon names and the dashes some systems put after a value', () => {
    expect(tidyText('chevron_left\nübersicht\nFLSA Status:\nExempt from FLSA ----\n---\nPay')).toBe('FLSA Status:\nExempt from FLSA\n\nPay');
  });

  it('drops copies of the title only above the advert', () => {
    const advert = 'We seek a researcher who can study how people behave online, with a large team and good data.';
    expect(tidyText(`Postdoc in CSS\n\nPOSTDOC IN CSS\n\n${advert}\n\nPostdoc in CSS`, 'Postdoc in CSS'))
      .toBe(`${advert}\n\nPostdoc in CSS`);
  });

  it('reads entities and removes the space a removed link leaves before a comma', () => {
    expect(tidyText('&euro;3.204 at rug.nl/gmw , or ask .')).toBe('€3.204 at rug.nl/gmw, or ask.');
  });

  it('does not touch tidy text, and running it twice changes nothing', () => {
    const text = 'About us\n\nWe study society – with data.\n\n• One\n• Two\n\nPay\n\n- 5 to 10 hours\n- $25';
    expect(tidyText(text)).toBe(text);
    const messy = ' A \n \n• \n b\n\n\n• c \n -->\n d';
    expect(tidyText(tidyText(messy))).toBe(tidyText(messy));
  });
});

describe('textBlocks', () => {
  it('splits paragraphs and lists', () => {
    expect(textBlocks('Duties:\n• One\n\n• Two\n\nPay\n$25 an hour')).toEqual([
      { type: 'paragraph', text: 'Duties:' },
      { type: 'list', items: ['One', 'Two'] },
      { type: 'paragraph', text: 'Pay\n$25 an hour' },
    ]);
  });
});

describe('summaryLine', () => {
  it('takes the first real paragraph', () => {
    const lead = 'The department seeks a postdoc to study polarization with large collections of social media data.';
    expect(summaryLine(`Application deadline: 2027-01-05.\n\nDepartment\n\n${lead}\n\nMore`)).toBe(lead);
    expect(summaryLine('Short advert.\n\nApply now.')).toBe('Short advert. Apply now.');
  });
});

describe('stripHtml, line breaks', () => {
  it('reads line breaks in the source as spaces and drops comments', () => {
    expect(stripHtml('<!-- <p>old</p> --><div>\n  <p>We seek\n   a postdoc.</p>\n\n  <p>Apply</p>\n </div>'))
      .toBe('We seek a postdoc.\n\nApply');
  });
  it('keeps the line breaks of plain text', () => {
    expect(stripHtml('Line one\nLine two <b>bold</b>')).toBe('Line one\nLine two bold');
  });
  it('gives capital letters for capital entities', () => {
    expect(decodeEntities('&Uuml;ber &uuml;ber 5&euro;')).toBe('Über über 5€');
  });
});
