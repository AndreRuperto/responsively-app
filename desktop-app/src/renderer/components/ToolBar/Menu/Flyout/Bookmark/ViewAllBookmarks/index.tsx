import {useDispatch} from 'react-redux';
import Button from 'renderer/components/Button';
import {IBookmarks} from 'renderer/store/features/bookmarks';
import {setAddress} from 'renderer/store/features/renderer';
import {KeyboardEventHandler, Ref, useState} from 'react';
import BookmarkListButton from './BookmarkListButton';
import BookmarkFlyout from './BookmarkFlyout';

export interface Props {
  bookmarks: IBookmarks[];
  handleBookmarkFlyout: () => void;
  /** The list panel (focus management lives in the parent Bookmark item). */
  ref?: Ref<HTMLDivElement>;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
}

const ViewAllBookmarks = ({bookmarks, handleBookmarkFlyout, ref, onKeyDown}: Props) => {
  const [currentBookmark, setCurrentBookmark] = useState<IBookmarks>({
    id: '',
    name: '',
    address: '',
  });
  const [openFlyout, setOpenFlyout] = useState(false);
  const dispatch = useDispatch();

  const areBookmarksPresent = bookmarks.length > 0;

  const handleBookmarkClick = (address: string) => {
    dispatch(setAddress(address));
    handleBookmarkFlyout();
  };

  return (
    <div>
      {/* Escape bubbles up from the focusable children; closing on it here is
          the standard dialog pattern, not an interaction on static content. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={ref}
        role="dialog"
        aria-label="Bookmarks"
        // Escape bubbles up from the focusable children; closing on it here is
        // the standard dialog pattern, not an interaction on static content.

        onKeyDown={onKeyDown}
        className="absolute top-0 right-[316px] z-50 flex max-h-[60vh] min-h-min flex-col overflow-x-auto overflow-y-auto rounded border bg-slate-100 focus:outline-none dark:bg-slate-900 dark:ring-white/40"
      >
        {bookmarks.map((bookmark) => {
          return (
            <div key={bookmark.id}>
              <BookmarkListButton
                bookmark={bookmark}
                handleBookmarkClick={handleBookmarkClick}
                setCurrentBookmark={setCurrentBookmark}
                setOpenFlyout={setOpenFlyout}
              />
            </div>
          );
        })}
        {!areBookmarksPresent && (
          <Button className="w-60 py-2" disabled disableHoverEffects>
            No bookmarks found{' '}
          </Button>
        )}
      </div>
      <div className="absolute right-[560px]">
        {openFlyout && (
          <BookmarkFlyout
            bookmark={currentBookmark}
            onChange={setCurrentBookmark}
            onClose={() => setOpenFlyout(false)}
          />
        )}
      </div>
    </div>
  );
};

export default ViewAllBookmarks;
