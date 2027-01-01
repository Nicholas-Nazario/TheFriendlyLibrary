const sanitize = require('sanitize-html')

module.exports = function formatReview(text) {
  const html = sanitize(text, {
    allowedTags: ['p','br','strong','b','em','i','u','s','blockquote','ul','ol','li','span'],
    allowedAttributes: {span:['class','tabindex']},
    transformTags: {
      span(tag, attributes) {
        if (attributes.class?.split(/\s+/).includes('spoiler')) {
          return {tagName:tag, attribs:{class:'spoiler', tabindex:'0'}}
        }
        return {tagName:tag, attribs:{}}
      }
    },
    exclusiveFilter: frame => frame.tag === 'p' && !frame.text.trim()
  })
  return html
}
