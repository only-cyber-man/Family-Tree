import re,sys
root=sys.argv[1]
p=root+"/mobile/app/_layout.tsx"; s=open(p).read()
assert s.count("\t\t\t<SideSafeArea>\n")==1 and s.count("\t\t\t</SideSafeArea>\n")==1
s=s.replace("\t\t\t<SideSafeArea>\n","\t\t\t<SideSafeArea>\n\t\t\t<Counted>\n").replace("\t\t\t</SideSafeArea>\n","\t\t\t</Counted>\n\t\t\t</SideSafeArea>\n")
s=s.replace('import { SideSafeArea } from "../src/components/SideSafeArea";\n','import { SideSafeArea } from "../src/components/SideSafeArea";\nimport { Counted } from "../src/Stress";\n')
open(p,"w").write(s)
p=root+"/mobile/app/add-relationship.tsx"; s=open(p).read()
mark="\tif (!full || !graph || !family || !owner) {\n"
assert s.count(mark)==1
hook='''\t// Test only: the form's own functions, for the driver.
\tconst stressId = useRef(Math.random()).current;
\t(globalThis as unknown as { __ft: unknown }).__ft = { id: stressId, n: suggestions.length, key: JSON.stringify(suggestions[0] ?? null), accept: () => suggestions[0] && accept(suggestions[0]), close, adding: () => !!adding };
'''
s=s.replace(mark,hook+mark)
open(p,"w").write(s)
# The finger taps while the sheet slides in; that must not count as "close".
p=root+"/mobile/src/components/Sheet.tsx"; s=open(p).read()
old=[x for x in ('pressBehavior={props.onPress ? "none" : "close"}','pressBehavior={props.pressBehavior ?? "close"}') if s.count(x)==1]
assert len(old)==1
open(p,"w").write(s.replace(old[0],'pressBehavior="none"'))
