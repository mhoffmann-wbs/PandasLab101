export default {
	'site.title': 'PandasLab101',
	'site.tagline': 'pandas you can see and try',
	'site.intro':
		'Watch step by step what each pandas call does to your table, then run real pandas right in the browser. Every page links to the official pandas documentation.',
	'nav.home': 'Home',
	'nav.menu': 'Menu',
	'nav.chapters': 'Chapters',
	'nav.language': 'Language',
	'nav.prev': 'Previous',
	'nav.next': 'Next',
	'nav.showModules': 'Modules in {chapter}',
	'theme.toggle': 'Switch colour theme',
	'chapter.label': 'Chapter {n}',
	'chapter.modules': 'Modules',
	'chapter.comingSoon': 'Coming soon',
	'chapter.count': '{n} modules',
	'chapter.countOne': '1 module',
	'module.tryThis': 'Try this',
	'module.content': 'Interactive explanation',
	'module.related': 'Related modules',
	'sqlView.toggle': 'Show the SQL equivalent next to the pandas code',
	'sqlView.heading': 'The same in SQL',
	'sqlView.show': 'Compare with SQL',
	'sqlView.hide': 'Hide SQL',
	'dialect.label': 'SQL dialect',
	'sql.editorLabel': 'SQL editor',
	'sql.run': 'Run',
	'sql.shortcut': 'Ctrl + Enter',
	'sql.running': 'Running…',
	'sql.starting': 'Starting {engine} in your browser. The first time takes a few seconds…',
	'sql.resetQuery': 'Reset query',
	'sql.resetDb': 'Reset database',
	'sql.fresh': 'Every run starts from the original data.',
	'sql.dbReset': 'The database is back to its original state.',
	'sql.rows': '{n} rows',
	'sql.rowsOne': '1 row',
	'sql.affected': '{command}: {n} rows changed',
	'sql.affectedOne': '{command}: 1 row changed',
	'sql.done': '{command}: done',
	'sql.noRows': 'The query returned no rows.',
	'sql.error': '{engine} reported an error',
	'sql.errorOf': '{engine} reported an error in statement {n}',
	'sql.txOpen':
		'A transaction is still open. Its changes are visible only to this session until COMMIT; ROLLBACK undoes them.',
	'sql.txFailed':
		'The transaction failed. {engine} refuses every statement until it ends: ROLLBACK (a COMMIT rolls back too).',
	'sql.txFresh': ' The next run starts from the original data anyway.',
	'sql.truncated': 'Showing the first {shown} of {n} rows.',
	'sql.ranOn': 'Ran on {engine} in {ms} ms',
	'sql.result': 'Result',
	'sql.resultOf': 'Result of statement {n}',
	'sql.differs': 'Differs between dialects',
	'sql.compare': 'Compare dialects',
	'sql.mysqlEquivalent':
		"MySQL can't run in the browser. You see the MySQL version; the PostgreSQL equivalent ran instead.",
	'sql.mysqlSame':
		"MySQL can't run in the browser, so this ran on PostgreSQL. The query is the same in MySQL.",
	'sql.mysqlEdited': "MySQL can't run in the browser, so your query ran on PostgreSQL.",
	'nav.practice': 'Practice',
	'nav.missions': 'Missions',
	'nav.sandbox': 'Sandbox',
	'nav.glossary': 'Glossary',
	'glossary.title': 'Glossary',
	'glossary.intro':
		'The pandas terms of this app in a few sentences each, with the modules that explain them and the pandas documentation.',
	'glossary.search': 'Search terms',
	'glossary.index': 'Jump to letter',
	'glossary.explained': 'Explained in',
	'glossary.docs': 'pandas documentation',
	'glossary.see': 'See also',
	'glossary.matches': '{n} terms shown',
	'glossary.matchesOne': '1 term shown',
	'glossary.none': 'No terms match your search.',
	'home.glossary': 'Look up a pandas term: what it means and where it is explained.',
	'notFound.title': 'Page not found',
	'notFound.back': 'Back to the start page',
	'home.missions':
		'Small jobs at the Selene greenhouse on the Moon. Your DataFrames are checked against the goals.',
	'home.sandbox': 'All greenhouse data loaded and ready: try anything you like.',
	'missions.title': 'Missions',
	'missions.chapterLink': 'Learn it first: chapter {n}, {chapter}',
	'missions.goalCount': '{n} goals',
	'missions.progress': '{done} of {n} goals reached',
	'missions.complete': 'Complete',
	'missions.forChapter': 'Missions for this chapter',
	'missions.goals': 'Goals',
	'missions.goalDone': 'reached',
	'missions.goalOpen': 'open',
	'missions.howTo':
		'Your code runs like a notebook cell. The goals check its last expression and every variable it assigns, so any code that gives the right DataFrame counts.',
	'missions.editor': 'Your code',
	'missions.checking': 'Checking your result against the goals…',
	'missions.reached': 'Goal reached: {goal}',
	'missions.reachedMany': '{n} goals reached',
	'missions.success': 'Mission complete!',
	'missions.next': 'Next mission: {title}',
	'missions.allDone': 'Back to all missions',
	'missions.hints': 'Hints',
	'missions.hint': 'Show a hint ({shown}/{n})',
	'missions.anotherHint': 'Another hint ({shown}/{n})',
	'missions.solution': 'Show the solution',
	'missions.hideSolution': 'Hide the solution',
	'missions.useCode': 'Put in the editor',
	'missions.stepThrough': 'Step through your last expression',
	'missions.hideSteps': 'Hide the steps',
	'missions.stepsNote': 'The steps of your last expression, on the original tables.',
	'missions.restart': 'Restart mission',
	'missions.restartDone':
		'The mission starts over: goals cleared, and your next run starts without variables.',
	'missions.feedbackError': 'Your code raised an error, so there is nothing to check yet.',
	'missions.feedbackNoResult':
		'Your code has no result to check. End it with an expression (like `warm`), or assign the result to a variable.',
	'missions.feedbackScalar':
		'Closest goal: “{goal}”. It asks for a single value; your result is a table.',
	'missions.feedbackTable':
		'Closest goal: “{goal}”. It asks for a table; your result is a single value.',
	'missions.feedbackColumns':
		'Closest goal: “{goal}”. It needs {expected} columns (counting a named index); your result has {actual}.',
	'missions.feedbackNames': 'Closest goal: “{goal}”. It needs the columns {names}.',
	'missions.feedbackRowCount':
		'Closest goal: “{goal}”. It needs {expected} rows; your result has {actual}.',
	'missions.feedbackOrder':
		'Closest goal: “{goal}”. The rows are right, but not in the order the goal asks for.',
	'missions.feedbackDtypes':
		'Closest goal: “{goal}”. The column {column} should be {expected}; yours is {actual}.',
	'missions.feedbackRows':
		'Closest goal: “{goal}”. The shape fits, but some values are different. Check your conditions.',
	'missions.feedbackNone': 'This result doesn’t match an open goal.',
	'capstone.title': 'Capstone: the first harvest report',
	'capstone.intro':
		'One story across the chapters: Mission Control wants a report on the first season, and you build it in five steps, from the raw tables to the CSV for the uplink. Each step starts with the work of the steps before it, so you can begin anywhere.',
	'capstone.step': 'step {n} of {total}',
	'capstone.stepLabel': 'Step {n}',
	'missions.intro':
		'Small jobs at the Selene greenhouse. Each mission tells you what the crew needs; you write the pandas code. Any code that gives the right DataFrame counts.',
	'sandbox.intro':
		'All Selene tables as CSV files, with pandas ready to go. Try anything: every run starts from the original files, and your variables carry over between runs, as in a notebook.',
	'sandbox.editor': 'Your code',
	'sandbox.clearVariables': 'Clear variables',
	'sandbox.variablesCleared': 'Your next run starts without variables.',
	'sandbox.load': 'Load {file} in the editor',
	'sandbox.history': 'History',
	'sandbox.historyEmpty': 'Code you run appears here.',
	'sandbox.clearHistory': 'Clear history',
	'sandbox.failed': 'error',
	'sandbox.data': 'The data',
	'sandbox.diagram': 'Tables of the Selene greenhouse and how they are linked',
	'sandbox.schemaHint': 'Select a table or a file to see what it holds and its first lines.',
	'sandbox.rawFiles': 'Raw files (as they come in, for cleaning)',
	'sandbox.otherFiles': 'Other formats (JSON, Excel)',
	'sandbox.shape': '{rows} rows × {cols} columns',
	'sandbox.head': 'The first lines of {file}',
	'frame.index': 'Index',
	'frame.verdict': 'Mask',
	'frame.read': 'read',
	'frame.new': 'new',
	'frame.sortAsc': 'sort key ↑',
	'frame.sortDesc': 'sort key ↓',
	'frame.empty': 'No rows',
	'frame.dropped': 'not passed on',
	'step.steps': 'Steps',
	'step.result': 'Result',
	'step.prev': 'Previous step',
	'step.next': 'Next step',
	'step.play': 'Play',
	'step.pause': 'Pause',
	'step.edit': 'Edit',
	'step.done': 'Done',
	'step.reset': 'Reset',
	'step.editorLabel': 'pandas expression',
	'step.syntaxError': 'Python syntax error',
	'step.unsupported': "This can't be shown step by step yet; it still runs in the Python panel.",
	'step.runtimeError': 'pandas raises {type}',
	'step.explainSource':
		'{table} as pd.read_csv reads it: {n} rows and {c} columns. The index on the left labels the rows 0 to {last}.',
	'step.explainColumn':
		'Picks the column {name}: a Series with the same index, so every value keeps its row label.',
	'step.explainColumns':
		'Picks {k} columns, in the order you list them: a DataFrame with the same index.',
	'step.explainCompare':
		'Compares row by row and gives a Series of True/False with the same index: a mask. {t} True, {f} False.',
	'step.explainCompareNaN':
		'A missing value (NaN) is never equal, bigger or smaller: those rows give False (with != they give True).',
	'step.explainArith': 'Computes row by row; a missing value (NaN) gives NaN.',
	'step.explainAnd': '& is True where both masks are True: {t} rows.',
	'step.explainOr': '| is True where at least one mask is True: {t} rows.',
	'step.explainXor': '^ is True where exactly one mask is True: {t} rows.',
	'step.explainNot': '~ flips every True to False and back: {t} True now.',
	'step.explainNeg': 'Changes the sign of every value.',
	'step.explainIsna': 'True where the value is missing (NaN): {t} rows.',
	'step.explainNotna': 'True where a value is present: {t} rows.',
	'step.explainBetween': 'True where the value lies between the two bounds: {t} rows.',
	'step.explainIsin': 'True where the value is one of the list: {t} rows.',
	'step.explainNotin': 'True where the value is not in the list: {t} rows.',
	'step.explainValueCounts':
		'value_counts() counts how often each value occurs: {k} different values. Rows of the same colour are counted together.',
	'step.explainNormalize':
		'normalize=True divides each count by the total, so the shares add up to 1.',
	'step.explainValueCountsNaN': 'Missing values (NaN) are not counted (dropna=True).',
	'step.explainResultCounts':
		'It is named {name}; its index holds the values that were counted and is named after the column, {col}.',
	'step.explainFilter':
		'Keeps the rows where the mask is True: {k} of {n}. The index keeps the original labels, so you can see which rows passed.',
	'step.explainLoc': '.loc selects by label: {k} of {n} rows.',
	'step.explainLocSlice': 'A label slice includes its end.',
	'step.explainIloc': '.iloc selects by position (0, 1, 2, …): {k} of {n} rows.',
	'step.explainIlocSlice': 'A position slice excludes its end, like a Python list.',
	'step.explainHead': 'The first {k} rows.',
	'step.explainTail': 'The last {k} rows.',
	'step.explainSort':
		'Sorts the rows by {keys}. The index labels travel with their rows, so the index is no longer in order.',
	'step.explainSortNaN': 'Missing values (NaN) go to the end (na_position="last").',
	'step.explainSortNaNFirst': 'Missing values (NaN) come first (na_position="first").',
	'step.explainSortTies':
		'Some rows have equal sort keys. pandas\' default sort may put them in another order than shown here; kind="stable" keeps their original order.',
	'step.explainAssign':
		'Adds {names} and returns a new DataFrame. The original DataFrame stays unchanged.',
	'step.explainAssignReplace': 'A column that already exists is replaced.',
	'step.explainReduce':
		'.{op}() reduces the column to one value: {v}. Missing values (NaN) are skipped.',
	'step.explainCount': '.count() counts the values that are not missing: {v}.',
	'step.explainResultFrame': 'The result: a DataFrame with {n} rows and {c} columns.',
	'step.explainResultSeries': 'The result: a Series with {n} values, dtype {dtype}.',
	'step.explainResultScalar': 'The result: a single value, {v}.',
	'step.explainResultRow':
		'The result: one row as a Series. Its index holds the column names; dtype {dtype} fits all its values.',
	'frame.removed': 'removed',
	'frame.changed': 'filled',
	'step.explainStrCase': 'Changes the case of every text; a missing value (NaN) stays NaN.',
	'step.explainStrStrip':
		'Removes spaces (or the characters you give) at the start and end of every text.',
	'step.explainStrLen':
		'Counts the characters of every text. A missing value stays NaN, which makes the result float64.',
	'step.explainStrTest':
		'True where the text matches: {t} rows. A missing value (NaN) gives False.',
	'step.explainStrReplace':
		'Replaces the pattern in every text; texts without it stay as they are.',
	'step.explainStrSlice':
		'Cuts characters out of every text by position, like slicing a Python string.',
	'step.explainWhere':
		'Keeps each value where the condition is True and replaces it where it is False: {k} replaced.',
	'step.explainMask':
		'The opposite of where: replaces each value where the condition is True: {k} replaced.',
	'step.explainMapDict': 'Looks up every value in the dict. A value that is not a key becomes NaN.',
	'step.explainApply':
		'Calls the function once per value, in plain Python. That works for anything, but is much slower than a vectorised operation on the whole column.',
	'step.explainFillna': 'Puts the value in place of every NaN: {k} filled.',
	'step.explainFfill':
		'Fills every NaN with the last value above it: {k} filled. A gap at the very top stays NaN.',
	'step.explainBfill':
		'Fills every NaN with the next value below it: {k} filled. A gap at the very bottom stays NaN.',
	'step.explainFillFrame':
		'Fills {k} missing cells (highlighted). Columns without a gap keep their dtype.',
	'step.explainAstype': 'Converts every value to dtype {dtype}.',
	'step.explainRound':
		'Rounds every value. Exactly halfway goes to the even neighbour, so 2.5 becomes 2.0.',
	'step.explainAbs': 'Drops the sign of every value.',
	'step.explainRank':
		'Gives every value its place in the order. Tied values share a place as method= says; NaN stays NaN unless na_option= places it.',
	'step.explainToNumeric':
		'Turns text into numbers. With errors="coerce", text that is not a number becomes NaN: {k} NaN in the result.',
	'step.explainCut':
		'Puts each value into the bin whose interval holds it: (a, b] includes b, not a, unless right=False. NaN and values outside every bin become NaN: {k} NaN in the result. The result is a category, its bins in order.',
	'step.explainDuplicated':
		'True where the row repeats another one: {t} rows. Rows of the same colour are equal.',
	'step.explainIsnaFrame':
		'A True/False for every cell: True where the value is missing. {t} cells.',
	'step.explainNotnaFrame':
		'A True/False for every cell: True where a value is present. {t} cells.',
	'step.explainDropna': 'Keeps the rows without a missing value: {k} of {n}.',
	'step.explainDropnaSubset': 'Only the highlighted columns count.',
	'step.explainDropnaAll': 'how="all": a row goes only if all its values are missing.',
	'step.explainDedupe':
		'Rows of the same colour are equal. The first of each set stays, the repeats go: {k} of {n} rows kept.',
	'step.explainDedupeSubset': 'Only the highlighted columns are compared.',
	'step.explainRename': 'New column names: {names}. The values stay as they are.',
	'step.explainDropColumns': 'Removes the columns {names}.',
	'step.explainDropRows': 'Removes the rows with the labels you list: {k} of {n} rows kept.',
	'step.explainNlargest':
		'Orders the rows by {keys}, largest first, and keeps the first {k}. Missing values (NaN) come after all others.',
	'step.explainNsmallest':
		'Orders the rows by {keys}, smallest first, and keeps the first {k}. Missing values (NaN) come after all others.',
	'step.explainSortIndex': 'Sorts the rows by their index labels.',
	'step.explainResetIndex': 'A fresh index 0, 1, 2, …; the old index becomes the column {name}.',
	'step.explainResetIndexDrop':
		'A fresh index 0, 1, 2, …; the old index is thrown away (drop=True).',
	'step.explainReduceFrame':
		'.{op}() reduces every column to one value: a Series indexed by the column names.',
	'frame.groupKey': 'group key',
	'step.explainResetIndexLevels':
		'A fresh index 0, 1, 2, …; each level of the old index becomes a column: {name}.',
	'step.explainGroup':
		'groupby sorts the rows into {k} groups by {keys}; rows of a group share a colour. Nothing is computed yet: that takes a method such as .sum().',
	'step.explainGroupNaN': 'Rows with a missing key (NaN) belong to no group (dropna=True).',
	'step.explainGroupColumns':
		'Picks the column to compute per group: {names}. The groups stay as they are.',
	'step.explainAggregate':
		'.{op}() runs once per group: each group of rows becomes one row of the result ({k} rows).',
	'step.explainAggregateSize':
		'.size() counts the rows of each group, rows with missing values included.',
	'step.explainAggregateCount':
		'.count() counts the values that are not missing, per group and column; .size() would count the rows.',
	'step.explainAgg': 'agg computes several results per group at once, one column each: {names}.',
	'step.explainResultGroups':
		'One row per group. The group key {keys} has become the index, in sorted order.',
	'step.explainResultGroupsMulti':
		'One row per combination of keys. The index has one level per key ({keys}): a MultiIndex.',
	'step.explainResultGroupsColumns':
		'One row per group. as_index=False keeps the keys as ordinary columns, with a fresh index 0, 1, 2, …',
	'step.explainTransform':
		'transform gives every row the {op} of its group: as many rows as the table ({n}), in the same order and with the same index.',
	'step.explainTransformNaN': 'A row with a missing key (NaN) belongs to no group and gets NaN.',
	'step.explainGroupFilter':
		'The function runs once per group and decides for all its rows: the rows of groups where it is True stay, {k} of {n}.',
	'step.explainAggLambda':
		'The lambda runs once per group, with that group’s values as a Series, and returns one value: the group’s row of the result ({k} rows).',
	'step.explainAggLambdaColumns':
		'With {c} columns it runs once per group and column: {calls} calls.',
	'step.explainGroupApply':
		'apply calls the function once per group ({k} calls), each time with that group’s rows: a DataFrame without the key column.',
	'step.explainGroupApplySeries':
		'apply calls the function once per group ({k} calls), each time with that group’s values as a Series.',
	'step.explainGroupApplyValue':
		'Each call returns one value, so the result has one row per group, with the keys as the index.',
	'step.explainGroupApplyColumns':
		'Each call returns a Series with the same labels: they become the columns, one row per group.',
	'step.explainGroupApplyStack':
		'Each call returns rows. pandas stacks them group after group and puts the group key in front of each row’s own label: a MultiIndex ({n} rows).',
	'step.explainGroupApplyFlat':
		'group_keys=False: the rows keep their own labels, stacked group after group ({n} rows).',
	'step.explainGroupApplyRestore':
		'group_keys=False, and every call returned its group’s rows in their order: pandas puts them back in the table’s order ({n} rows).',
	'step.explainReadCsv': '{table} as pd.read_csv reads it: {n} rows and {c} columns.',
	'step.explainParseDates':
		'parse_dates reads {names} as datetimes (datetime64[us]) instead of text.',
	'step.explainIndexCol':
		'index_col makes {name} the index: a DatetimeIndex, so every row is labelled by its time.',
	'step.explainToDatetime':
		'pd.to_datetime reads every text as a point in time: datetime64[us]. A missing value becomes NaT (not a time).',
	'step.explainDtField':
		'.dt reaches into every datetime and takes one part of it: {part}, as whole numbers (int32).',
	'step.explainDayName': '.dt.day_name() gives the name of each weekday, as text.',
	'step.explainFloor':
		'.dt.floor rounds every time down to the start of its interval: times in the same interval become equal.',
	'step.explainDtNormalize': '.dt.normalize() sets every time to midnight and keeps the date.',
	'step.explainTotalSeconds': '.dt.total_seconds() turns every duration into a number of seconds.',
	'step.explainCompareDates':
		'Next to datetimes, pandas reads the text as a datetime too, so the comparison is about time, not letters.',
	'step.explainTimeArith':
		'Datetime minus datetime is a duration (timedelta64[us]); datetime plus a duration is a datetime again.',
	'step.explainShift':
		'shift({p}) moves every value {p} row(s) down; the first row has nothing above it and gets NaN.',
	'step.explainShiftUp':
		'shift({p}) moves every value {k} row(s) up; the last row has nothing below it and gets NaN.',
	'step.explainDiff':
		'diff({p}) subtracts the value {p} row(s) above from each value: the change since then. The first row gets NaN.',
	'step.explainDiffTime': 'Between two datetimes the difference is a duration (timedelta64[us]).',
	'step.explainCumsum':
		'Adds up from the top: each row gets the total of its value and every value above it. NaN stays NaN and is skipped.',
	'step.explainCummax':
		'Each row gets the largest value so far, from the first row down to it. NaN stays NaN and is skipped.',
	'step.explainCummin':
		'Each row gets the smallest value so far, from the first row down to it. NaN stays NaN and is skipped.',
	'step.explainGroupCum':
		'{op} works within each group: the running value starts again at the first row of every group (in table order).',
	'step.explainIdx':
		'.{op}() returns the index label of the first row with the largest (idxmax) or smallest (idxmin) value: {v}. NaN is skipped.',
	'step.explainExpanding':
		'expanding().{op}() computes the {op} over a window that always starts at the first row and grows by one row at a time.',
	'step.explainGroupShift':
		'shift works within each group: a value moves down to the next row of the same group (in table order); the first row of each group gets NaN.',
	'step.explainGroupDiff':
		'diff works within each group: every row is compared with the row above it in the same group (in table order); the first row of each group gets NaN.',
	'step.explainResample':
		'resample("{rule}") sorts the rows into time bins of {rule}, by {key}; rows of a bin share a colour. Each bin is labelled by its start. Nothing is computed yet.',
	'step.explainResampleEmpty':
		'{k} bin(s) have no rows at all. They still get a row: NaN for mean, min, max and first, 0 for sum, count and size.',
	'step.explainResultResample':
		'One row per bin, labelled by the start of the bin: a DatetimeIndex with no gaps.',
	'step.explainWindow':
		'rolling({w}).{op}() computes the {op} over a window of {w} rows, this row and the ones above it, and moves down one row at a time.',
	'step.explainWindowCenter': 'center=True puts the window around the row instead of above it.',
	'step.explainWindowTime':
		'rolling({w}).{op}() takes every row of the last {w} up to this row, however many that is: where rows are missing, the window holds fewer.',
	'step.explainWindowNaN':
		'A window with fewer values than min_periods gives NaN: {k} row(s) here.',
	'step.explainEwm':
		"ewm(…).mean() gives each row a weighted mean of itself and every row above it. alpha = {a}: going one row back, the weight shrinks by the factor 1 − alpha = {f}, so recent rows count most. The weight column shows the weights in the selected row's mean.",
	'step.weight': 'weight',
	'step.windowOf': 'Window of row {label}',
	'step.windowPrev': 'Window of the previous row',
	'step.windowNext': 'Window of the next row',
	'frame.joinKey': 'merge key',
	'step.explainMatch':
		'Looks up the key of every row ({keys}) in the other table: {matched} of {n} rows find a partner; the new column counts the partners.',
	'step.explainMatchLost':
		'Rows without a partner ({k}) are lost: how="{how}" keeps only rows that match.',
	'step.explainMatchKept':
		'how="{how}" keeps rows without a partner ({k}) and fills the other table\'s columns with NaN.',
	'step.explainMatchMany': 'A row with several partners appears once per partner in the result.',
	'step.explainMerge':
		'The result: {rows} rows, each a row of the left table next to its partner from the right table (new columns). Rows with the same key share a colour; the index is new, 0, 1, 2, …',
	'step.explainMergeRightOnly':
		'{k} rows of the right table had no partner; their left-hand columns are NaN.',
	'step.explainJoin':
		"join matches the key with the index of the other table: {rows} rows. The result keeps the left table's index.",
	'step.explainConcat':
		"Stacks the rows of {k} tables, one after the other; each colour is one table. A column a table doesn't have is filled with NaN.",
	'step.explainConcatIndex': 'The index labels are kept, so they can repeat.',
	'step.explainConcatIgnore': 'ignore_index=True gives a fresh index 0, 1, 2, …',
	'step.explainSetIndex':
		'The column {names} becomes the index: its values now label the rows, and it is no longer a column.',
	'step.explainMelt':
		'melt turns columns into rows (wide → long): every row of the table becomes one row per melted column ({k} rows now). {var} holds the old column name, {value} its value; rows of the same colour came from the same column.',
	'step.explainPivot':
		"pivot spreads the values into one column per distinct {columns} and one row per {index} (long → wide). Labels are sorted; a combination that doesn't occur is NaN.",
	'step.explainPivotTable':
		'pivot_table groups the rows by {index}{columns} and aggregates the values with {agg}: one cell per combination. Labels are sorted; a combination without rows is NaN unless fill_value fills it.',
	'step.explainUnstack':
		"unstack moves the last index level ({level}) into the columns (long → wide). A combination that doesn't occur is NaN unless fill_value fills it.",
	'step.explainStack':
		'stack moves the column names into the index as a new last level (wide → long): one row per cell, NaN included.',
	'step.explainCrosstab':
		'crosstab counts how often each combination occurs: one row per {index}, one column per {columns}, 0 where a pair never occurs.',
	'module.docs': 'pandas documentation',
	'docs.reference': 'API reference',
	'docs.guide': 'User Guide',
	'docs.note': 'The official docs, in English, for the latest pandas release.',
	'python.show': 'Python code',
	'python.copy': 'Copy',
	'python.copied': 'Copied!',
	'python.note':
		'Real pandas in your browser (Pyodide). The Selene data files (CSV, JSON, Excel) are in the working directory, so the code runs unchanged on your own computer next to them.',
	'python.reset': 'Reset code',
	'python.shortcut': 'Ctrl + Enter',
	'python.editorLabel': 'Python code, editable',
	'python.run': 'Run in browser',
	'python.runAgain': 'Run again',
	'python.loading':
		'Loading Python and pandas – the first run downloads them and can take a minute…',
	'python.packages': 'Loading packages…',
	'python.running': 'Running…',
	'python.output': 'Output',
	'python.figure': 'Chart {n} drawn by matplotlib',
	'python.error': 'Python reported an error',
	'python.noOutput': 'The code ran without printing anything.'
};
