#import "Taps.h"

// XCTest's own classes, not public: the only way to put two taps 50 ms apart.
@interface NSObject (FTPrivateTouches)
- (instancetype)initForTouchAtPoint:(CGPoint)point offset:(double)offset;
- (void)moveToPoint:(CGPoint)point atOffset:(double)offset;
- (void)liftUpAtOffset:(double)offset;
- (instancetype)initWithName:(NSString *)name interfaceOrientation:(NSInteger)orientation;
- (void)addPointerEventPath:(id)path;
+ (id)sharedDevice;
- (id)eventSynthesizer;
- (void)synthesizeEvent:(id)event completion:(void (^)(BOOL, NSError *))completion;
@end

NSString *FTTouch(NSArray<NSArray<NSNumber *> *> *touches) {
	Class Record = NSClassFromString(@"XCSynthesizedEventRecord"), Path = NSClassFromString(@"XCPointerEventPath");
	if (!Record || !Path) return @"no touch classes";
	@try {
		id record = [[Record alloc] initWithName:@"touches" interfaceOrientation:1];
		double last = 0;
		for (NSArray<NSNumber *> *t in touches) {
			double down = t[2].doubleValue, up = t[3].doubleValue;
			CGPoint a = CGPointMake(t[0].doubleValue, t[1].doubleValue);
			id path = [[Path alloc] initForTouchAtPoint:a offset:down];
			if (t.count >= 6) {
				CGPoint b = CGPointMake(t[4].doubleValue, t[5].doubleValue);
				// A seventh number says when the finger arrives; it then rests until it lifts.
				double there = t.count >= 7 ? t[6].doubleValue : down + (up - down) * 0.95;
				int steps = MAX(12, (int)((there - down) * 60));
				for (int i = 1; i <= steps; i++) {
					double k = (double)i / steps;
					[path moveToPoint:CGPointMake(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k) atOffset:down + (there - down) * k];
				}
			}
			[path liftUpAtOffset:up];
			[record addPointerEventPath:path];
			last = MAX(last, up);
		}
		__block BOOL done = NO;
		__block NSString *wrong = nil;
		id synthesizer = [[NSClassFromString(@"XCUIDevice") sharedDevice] eventSynthesizer];
		if (!synthesizer) return @"no synthesizer";
		[synthesizer synthesizeEvent:record
						  completion:^(BOOL ok, NSError *error) {
							  if (error) wrong = error.localizedDescription;
							  done = YES;
						  }];
		NSDate *end = [NSDate dateWithTimeIntervalSinceNow:last + 10];
		while (!done && end.timeIntervalSinceNow > 0) [NSRunLoop.currentRunLoop runMode:NSDefaultRunLoopMode beforeDate:[NSDate dateWithTimeIntervalSinceNow:0.01]];
		return done ? wrong : @"no answer";
	} @catch (NSException *e) {
		return e.reason ?: e.name;
	}
}
