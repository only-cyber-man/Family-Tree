#import <CoreGraphics/CoreGraphics.h>
#import <Foundation/Foundation.h>

/// Fingers at exact moments. Each touch is [x, y, down, up] or, for a swipe, [x, y, down, up, x2, y2] or [x, y, down, up, x2, y2, arrives]; seconds from now.
/// Returns what went wrong, or nil.
NSString *_Nullable FTTouch(NSArray<NSArray<NSNumber *> *> *_Nonnull touches);
