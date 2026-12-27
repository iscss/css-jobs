import LinkifiedText from './LinkifiedText';
import { textBlocks } from '../../../supabase/functions/_shared/tidy.ts';

interface PostingTextProps {
  text: string;
  /** The job's title, so copies of it above the advert are not shown again. */
  title?: string;
}

/** A posting's plain text as paragraphs and bulleted lists, without the empty space sites leave in it. */
const PostingText = ({ text, title }: PostingTextProps) => (
  <div className="space-y-3 text-sm leading-relaxed text-gray-700">
    {textBlocks(text, title).map((block, i) =>
      block.type === 'list' ? (
        <ul key={i} className="list-disc space-y-1 pl-5">
          {block.items.map((item, j) => (
            <li key={j}><LinkifiedText text={item} /></li>
          ))}
        </ul>
      ) : (
        <p key={i} className="whitespace-pre-line"><LinkifiedText text={block.text} /></p>
      ),
    )}
  </div>
);

export default PostingText;
