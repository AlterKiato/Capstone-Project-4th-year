"""Create and render an entirely synthetic, small PR7 upload fixture."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path('test-results/pr7/python-tools').resolve()))
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.pagesizes import A4
import pypdfium2 as pdfium

out = Path('test-results/pr7/pdf')
out.mkdir(parents=True, exist_ok=True)
pdf = out / 'synthetic-pr7-manuscript.pdf'
if pdf.exists():
    raise RuntimeError('Existing fixture retained; do not overwrite.')
styles = getSampleStyleSheet()
story = []
def paragraph(text, style='BodyText'):
    story.append(Paragraph(text, styles[style]))
    story.append(Spacer(1, 12))
paragraph('PR7 Synthetic Research Fixture', 'Title')
paragraph('CONTROLLED PREVIEW TEST DATA - NOT AN ACTUAL STUDY', 'Heading2')
paragraph('Fixture namespace: pr72-20261208-review. This document is for testing authorized PDF uploads, retrieval and concurrent read performance. It contains no real manuscript, participant information, academic decision or research findings.')
paragraph('Project overview', 'Heading2')
paragraph('The synthetic project describes a classroom resource inventory. Its only purpose is to provide a representative multi-page research document for controlled application testing. All labels and examples are fictional.')
paragraph('Objectives', 'Heading2')
paragraph('Confirm that an authorized group member can submit a small PDF, that the exact version appears in submission history, and that the currently assigned Research Adviser can retrieve that version through the existing protected workflow.')
paragraph('Boundaries', 'Heading2')
paragraph('This fixture does not represent approval, clearance, external evaluation, publication, student consent, institutional confirmation or verified email ownership. No generative AI service or external notification is required by this document.')
story.append(PageBreak())
paragraph('Synthetic Method and Data Notes', 'Title')
paragraph('TEST FIXTURE ONLY', 'Heading2')
paragraph('A fictional checklist lists three resource categories: printed references, empty notebooks and sample folders. Example identifiers are Fixture A, Fixture B and Fixture C. No observations were collected from real people or institutions.')
paragraph('Expected application handling', 'Heading2')
paragraph('The application retains its normal authorization, private Storage, file-size checks, upload intent and finalization rules. The file should remain bound to its own synthetic project and submission version. Access by an unassigned account must continue to be denied.')
paragraph('Retention', 'Heading2')
paragraph('Keep this synthetic fixture and its application history after PR7.2. Do not reset sequences, overwrite earlier versions, fabricate academic decisions or delete records automatically. Any later cleanup requires separately scoped authorization.')
SimpleDocTemplate(str(pdf), pagesize=A4, rightMargin=60, leftMargin=60, topMargin=54, bottomMargin=54).build(story)
document = pdfium.PdfDocument(str(pdf))
assert len(document) == 2 and pdf.stat().st_size < 10 * 1024 * 1024
for index in range(len(document)):
    page = document[index]
    text = page.get_textpage().get_text_range()
    assert 'Synthetic' in text
    page.render(scale=1.2).to_pil().save(out / f'fixture-page-{index+1}.png')
print({'pages': len(document), 'bytes': pdf.stat().st_size, 'syntheticOnly': True, 'renderedPages': 2})
